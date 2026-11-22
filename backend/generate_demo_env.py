"""Generate local-only demo credentials without overwriting existing configuration."""

import base64
import os
import secrets
from pathlib import Path

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey


def key():
    private = Ed25519PrivateKey.generate().private_bytes(
        serialization.Encoding.Raw,
        serialization.PrivateFormat.Raw,
        serialization.NoEncryption(),
    )
    return base64.b64encode(private).decode("ascii")


path = Path(".env")
variables = {
    "DEMO_ISSUER_TOKEN": secrets.token_urlsafe(32),
    "DEMO_HOLDER_TOKEN": secrets.token_urlsafe(32),
    "DEMO_VERIFIER_TOKEN": secrets.token_urlsafe(32),
    "DEMO_ISSUER_KEY": key(),
    "DEMO_HOLDER_KEY": key(),
}
fd = os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
with os.fdopen(fd, "w", encoding="utf-8") as file:
    for name, value in variables.items():
        file.write(f"export {name}='{value}'\n")
print("Created .env with local synthetic-demo secrets. Do not share or commit it.")
