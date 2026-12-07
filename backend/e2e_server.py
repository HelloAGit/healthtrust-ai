"""Local browser-test API. Synthetic only, live Testnet calls disabled."""
import os
import time
from pathlib import Path
import jwt
from cryptography.fernet import Fernet
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
import uvicorn
from healthtrust.api import create_app
from healthtrust.config import Config
from healthtrust.store import Base, Store

target = Path("work/e2e")
target.mkdir(parents=True, exist_ok=True)
key = Ed25519PrivateKey.generate()
cfg = Config(database_url="sqlite:///./work/e2e/platform.db", encryption_key=Fernet.generate_key().decode(),
    auth_public_key=key.public_key().public_bytes(serialization.Encoding.PEM, serialization.PublicFormat.SubjectPublicKeyInfo).decode(),
    issuer_did="did:ccd:testnet:sci:42:0/issuer/", schema_url="https://synthetic.example/schema.json",
    metadata_url="https://synthetic.example/metadata.json", origin="http://127.0.0.1:3002", rate_limit=1000)
store = Store(cfg)
# This dedicated, ignored E2E database has disposable synthetic test records only.
Base.metadata.drop_all(store.engine)
Base.metadata.create_all(store.engine)
store.engine.dispose()
now = int(time.time())
for role in ("issuer", "holder", "verifier", "auditor", "governor"):
    (target / f"{role}.token").write_text(jwt.encode({"iss": cfg.auth_issuer, "aud": cfg.auth_audience,
        "sub": f"synthetic-{role}", "tenant": "synthetic-e2e", "roles": [role],
        "iat": now, "nbf": now, "exp": now + 3600}, key, algorithm="EdDSA"))
uvicorn.run(create_app(cfg), host="127.0.0.1", port=8001)
