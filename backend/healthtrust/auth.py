from dataclasses import dataclass
import jwt
from fastapi import HTTPException


@dataclass(frozen=True)
class Principal:
    tenant: str
    subject: str
    roles: frozenset[str]

    def require(self, *roles):
        if not self.roles.intersection(roles):
            raise HTTPException(403, "Insufficient permission")


def authenticate(config, authorization: str | None) -> Principal:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401, "Bearer token required", headers={"WWW-Authenticate": "Bearer"})
    try:
        claims = jwt.decode(
            authorization[7:], config.auth_public_key, algorithms=["EdDSA"],
            issuer=config.auth_issuer, audience=config.auth_audience,
            options={"require": ["iss", "aud", "sub", "exp", "iat", "nbf", "tenant", "roles"]},
        )
        if (not isinstance(claims["tenant"], str) or not 1 <= len(claims["tenant"]) <= 100
                or not isinstance(claims["sub"], str) or not 1 <= len(claims["sub"]) <= 200
                or not isinstance(claims["roles"], list)
                or any(r not in {"issuer", "holder", "verifier", "auditor", "governor"} for r in claims["roles"])):
            raise ValueError("Invalid principal")
        return Principal(claims["tenant"], claims["sub"], frozenset(claims["roles"]))
    except (jwt.InvalidTokenError, ValueError, TypeError) as exc:
        raise HTTPException(401, "Invalid access token") from exc
