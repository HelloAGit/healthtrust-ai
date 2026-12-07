"""Generate synthetic local auth material without printing private keys or tokens."""
import os
import time
from pathlib import Path
import jwt
from cryptography.fernet import Fernet
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey

target = Path("work/local")
target.mkdir(parents=True, exist_ok=True)
if Path(".env.platform").exists() or (target / "auth-public.pem").exists():
    raise SystemExit("Local environment already exists; refusing to overwrite")
key = Ed25519PrivateKey.generate()
public = key.public_key().public_bytes(serialization.Encoding.PEM, serialization.PublicFormat.SubjectPublicKeyInfo)
(target / "auth-public.pem").write_bytes(public)
now = int(time.time())
for role in ("issuer", "holder", "verifier", "auditor", "governor"):
    token = jwt.encode({"iss": "https://healthtrust.local", "aud": "healthtrust-api", "sub": f"synthetic-{role}",
        "tenant": "synthetic-hospital", "roles": [role], "iat": now, "nbf": now, "exp": now + 28800}, key, algorithm="EdDSA")
    with os.fdopen(os.open(target / f"{role}.token", os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "w") as f:
        f.write(token)
with os.fdopen(os.open(".env.platform", os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "w") as f:
    f.write(f"PLATFORM_DATABASE_URL=sqlite:///./platform.db\nSTORAGE_ENCRYPTION_KEY={Fernet.generate_key().decode()}\n"
        "AUTH_PUBLIC_KEY_FILE=work/local/auth-public.pem\nENABLE_LIVE_TESTNET=false\n")
print("Created .env.platform and eight-hour role tokens in work/local. Private authentication key was discarded.")
