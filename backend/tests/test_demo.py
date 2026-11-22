import time

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from fastapi.testclient import TestClient

from app import Credential, ProofRequest, Settings, create_app


@pytest.fixture
def demo(tmp_path):
    settings = Settings(
        database_url=f"sqlite:///{tmp_path / 'test.db'}",
        issuer_token="i" * 32,
        holder_token="h" * 32,
        verifier_token="v" * 32,
        issuer_key=Ed25519PrivateKey.generate(),
        holder_key=Ed25519PrivateKey.generate(),
        frontend_origin="http://localhost:3000",
    )
    app = create_app(settings)
    with TestClient(app) as client:
        yield client, app, settings


def headers(role):
    return {"Authorization": f"Bearer {role * 32}"}


def issue(client):
    response = client.post("/v1/credentials", headers=headers("i"), json={
        "specialty": "Cardiology", "registration_status": "active", "training": "BLS",
    })
    assert response.status_code == 200
    return response.json()["credential_id"]


def request_and_approve(client, credential_id):
    request = client.post("/v1/requests", headers=headers("v"), json={"credential_id": credential_id})
    assert request.status_code == 200
    request_id = request.json()["request_id"]
    preview = client.get(f"/v1/requests/{request_id}/preview", headers=headers("h"))
    assert preview.status_code == 200
    assert preview.json()["disclosure"]["vc"]["credentialSubject"]["specialty"] == "Cardiology"
    assert preview.json()["selective_disclosure"] is False
    assert client.post(f"/v1/requests/{request_id}/approve", headers=headers("h")).status_code == 200
    return request_id


def test_end_to_end_and_replay(demo):
    client, _, _ = demo
    credential_id = issue(client)
    assert client.get("/v1/wallet", headers=headers("h")).json()[0]["id"] == credential_id
    request_id = request_and_approve(client, credential_id)
    result = client.post(f"/v1/requests/{request_id}/verify", headers=headers("v"))
    assert result.status_code == 200
    assert result.json()["verified"] is True
    assert client.post(f"/v1/requests/{request_id}/verify", headers=headers("v")).status_code == 400


def test_consent_and_roles_are_required(demo):
    client, _, _ = demo
    credential_id = issue(client)
    assert client.get("/v1/wallet", headers=headers("v")).status_code == 401
    assert client.post("/v1/credentials", headers=headers("h"), json={}).status_code == 401
    request_id = client.post("/v1/requests", headers=headers("v"), json={
        "credential_id": credential_id,
    }).json()["request_id"]
    assert client.post(f"/v1/requests/{request_id}/verify", headers=headers("v")).status_code == 400
    assert client.post(f"/v1/requests/{request_id}/approve", headers=headers("v")).status_code == 401


def test_revocation_blocks_verification(demo):
    client, _, _ = demo
    credential_id = issue(client)
    request_id = request_and_approve(client, credential_id)
    assert client.post(f"/v1/credentials/{credential_id}/revoke", headers=headers("i")).status_code == 200
    assert client.post(f"/v1/requests/{request_id}/verify", headers=headers("v")).status_code == 400


@pytest.mark.parametrize("attack", ["audience", "nonce", "signature", "expired"])
def test_invalid_presentations_fail_closed(demo, attack):
    client, app, settings = demo
    request_id = request_and_approve(client, issue(client))
    with app.state.sessions() as session:
        request = session.get(ProofRequest, request_id)
        payload = jwt.decode(request.presentation, options={"verify_signature": False})
        if attack == "audience":
            payload["aud"] = "urn:other"
        elif attack == "nonce":
            payload["nonce"] = "wrong"
        elif attack == "expired":
            payload["exp"] = int(time.time()) - 1
        key = Ed25519PrivateKey.generate() if attack == "signature" else settings.holder_key
        request.presentation = jwt.encode(payload, key, algorithm="EdDSA")
        session.commit()
    assert client.post(f"/v1/requests/{request_id}/verify", headers=headers("v")).status_code == 400


@pytest.mark.parametrize("attack", ["tampered", "untrusted", "expired"])
def test_invalid_credentials_fail_closed(demo, attack):
    client, app, settings = demo
    credential_id = issue(client)
    request_id = request_and_approve(client, credential_id)
    with app.state.sessions() as session:
        request = session.get(ProofRequest, request_id)
        credential = session.get(Credential, credential_id)
        payload = jwt.decode(credential.token, options={"verify_signature": False})
        if attack == "expired":
            payload["exp"] = int(time.time()) - 1
        key = Ed25519PrivateKey.generate() if attack == "untrusted" else settings.issuer_key
        token = jwt.encode(payload, key, algorithm="EdDSA")
        if attack == "tampered":
            header, body, signature = token.split(".")
            signature = ("A" if signature[0] != "A" else "B") + signature[1:]
            token = ".".join((header, body, signature))
        credential.token = token
        presentation = jwt.decode(request.presentation, options={"verify_signature": False})
        presentation["credential"] = token
        request.presentation = jwt.encode(presentation, settings.holder_key, algorithm="EdDSA")
        session.commit()
    assert client.post(f"/v1/requests/{request_id}/verify", headers=headers("v")).status_code == 400
