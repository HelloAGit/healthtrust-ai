from fastapi.testclient import TestClient
from healthtrust.vercel import create_vercel_app


def test_unconfigured_host_is_explicit_and_operations_fail_closed(monkeypatch):
    for name in ("PLATFORM_DATABASE_URL", "STORAGE_ENCRYPTION_KEY", "AUTH_PUBLIC_KEY_PEM", "AUTH_ISSUER", "AUTH_AUDIENCE", "PUBLIC_API_URL"):
        monkeypatch.delenv(name, raising=False)
    with TestClient(create_vercel_app()) as client:
        response = client.get("/health")
        assert response.status_code == 200
        assert response.json()["mode"] == "setup-required"
        assert response.json()["live_calls_enabled"] is False
        assert client.get("/v2/overview").status_code == 503
        assert client.post("/v2/credentials/drafts", json={"synthetic": True}).status_code == 503


def test_hosted_sqlite_is_never_treated_as_persistent_storage(monkeypatch):
    monkeypatch.setenv("PLATFORM_DATABASE_URL", "sqlite:////tmp/ephemeral.db")
    with TestClient(create_vercel_app()) as client:
        assert "POSTGRESQL_DATABASE_REQUIRED" in client.get("/health").json()["missing_configuration"]
