"""Synthetic, single-organization credential demonstration; not a production wallet."""

import base64
import hmac
import os
import secrets
import time
import uuid
from contextlib import asynccontextmanager
from dataclasses import dataclass
from typing import Annotated, Literal

import jwt
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import Boolean, Integer, String, Text, create_engine, select, update
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, sessionmaker


class Base(DeclarativeBase):
    pass


class Credential(Base):
    __tablename__ = "credentials"
    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    subject: Mapped[str] = mapped_column(String(100), index=True)
    token: Mapped[str] = mapped_column(Text)
    revoked: Mapped[bool] = mapped_column(Boolean, default=False)


class ProofRequest(Base):
    __tablename__ = "proof_requests"
    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    credential_id: Mapped[str] = mapped_column(String(36), index=True)
    nonce: Mapped[str] = mapped_column(String(100))
    expires_at: Mapped[int] = mapped_column(Integer)
    presentation: Mapped[str | None] = mapped_column(Text, nullable=True)
    consumed: Mapped[bool] = mapped_column(Boolean, default=False)


class AuditEvent(Base):
    __tablename__ = "audit_events"
    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    action: Mapped[str] = mapped_column(String(50))
    object_id: Mapped[str] = mapped_column(String(36))
    timestamp: Mapped[int] = mapped_column(Integer)


@dataclass(frozen=True)
class Settings:
    database_url: str
    issuer_token: str
    holder_token: str
    verifier_token: str
    issuer_key: Ed25519PrivateKey
    holder_key: Ed25519PrivateKey
    frontend_origin: str

    @classmethod
    def from_env(cls):
        def required(name: str) -> str:
            value = os.environ.get(name)
            if not value:
                raise RuntimeError(f"{name} must be configured")
            return value

        def key(name: str) -> Ed25519PrivateKey:
            return Ed25519PrivateKey.from_private_bytes(
                base64.b64decode(required(name), validate=True)
            )

        tokens = [required(f"DEMO_{role}_TOKEN") for role in ("ISSUER", "HOLDER", "VERIFIER")]
        if any(len(token) < 32 for token in tokens) or len(set(tokens)) != 3:
            raise RuntimeError("Demo role tokens must be distinct and at least 32 characters")
        return cls(
            os.getenv("DATABASE_URL", "sqlite:///./healthtrust.db"),
            *tokens,
            key("DEMO_ISSUER_KEY"),
            key("DEMO_HOLDER_KEY"),
            os.getenv("FRONTEND_ORIGIN", "http://localhost:3000"),
        )


class IssueInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    specialty: str = Field(min_length=1, max_length=80)
    registration_status: Literal["active", "inactive"]
    training: str = Field(min_length=1, max_length=100)
    valid_days: int = Field(default=90, ge=1, le=365)


class RequestInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    credential_id: str = Field(min_length=36, max_length=36)


ISSUER = "urn:healthtrust:demo:issuer"
SUBJECT = "urn:healthtrust:demo:clinician"
AUDIENCE = "urn:healthtrust:demo:hospital"


def create_app(settings: Settings | None = None) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app: FastAPI):
        config = settings or Settings.from_env()
        connect_args = {"check_same_thread": False} if config.database_url.startswith("sqlite") else {}
        engine = create_engine(config.database_url, connect_args=connect_args, pool_pre_ping=True)
        Base.metadata.create_all(engine)
        app.state.settings = config
        app.state.sessions = sessionmaker(engine, expire_on_commit=False)
        yield
        engine.dispose()

    app = FastAPI(title="HealthTrust synthetic demo", version="0.1.0", lifespan=lifespan)
    origin = settings.frontend_origin if settings else os.getenv("FRONTEND_ORIGIN", "http://localhost:3000")
    app.add_middleware(
        CORSMiddleware, allow_origins=[origin], allow_methods=["GET", "POST"],
        allow_headers=["Authorization", "Content-Type"],
    )

    def db():
        with app.state.sessions() as session:
            yield session

    def role(name: str):
        def check(authorization: Annotated[str | None, Header()] = None):
            expected = getattr(app.state.settings, f"{name}_token")
            if not authorization or not hmac.compare_digest(
                authorization.encode("utf-8"), f"Bearer {expected}".encode("utf-8")
            ):
                raise HTTPException(401, "Unauthorized")
        return check

    def audit(session: Session, action: str, object_id: str):
        session.add(AuditEvent(id=str(uuid.uuid4()), action=action, object_id=object_id, timestamp=int(time.time())))

    def credential_or_404(session: Session, credential_id: str) -> Credential:
        credential = session.get(Credential, credential_id)
        if credential is None:
            raise HTTPException(404, "Credential not found")
        return credential

    def request_or_404(session: Session, request_id: str) -> ProofRequest:
        proof_request = session.get(ProofRequest, request_id)
        if proof_request is None:
            raise HTTPException(404, "Request not found")
        return proof_request

    def decode_credential(token: str) -> dict:
        try:
            return jwt.decode(
                token, app.state.settings.issuer_key.public_key(), algorithms=["EdDSA"],
                issuer=ISSUER, subject=SUBJECT,
                options={"require": ["iss", "sub", "iat", "nbf", "exp", "jti", "vc"]},
            )
        except jwt.InvalidTokenError as exc:
            raise HTTPException(400, "Credential verification failed") from exc

    @app.get("/health")
    def health():
        return {"status": "ok", "mode": "synthetic-demo"}

    @app.post("/v1/credentials", dependencies=[Depends(role("issuer"))])
    def issue(data: IssueInput, session: Session = Depends(db)):
        now = int(time.time())
        credential_id = str(uuid.uuid4())
        claims = {
            "iss": ISSUER, "sub": SUBJECT, "jti": credential_id, "iat": now,
            "nbf": now, "exp": now + data.valid_days * 86400,
            "vc": {
                "@context": ["https://www.w3.org/2018/credentials/v1"],
                "type": ["VerifiableCredential", "SyntheticProfessionalCredential"],
                "issuer": ISSUER,
                "credentialSubject": {
                    "id": SUBJECT, "specialty": data.specialty,
                    "registrationStatus": data.registration_status, "training": data.training,
                },
            },
        }
        token = jwt.encode(claims, app.state.settings.issuer_key, algorithm="EdDSA")
        session.add(Credential(id=credential_id, subject=SUBJECT, token=token))
        audit(session, "issued", credential_id)
        session.commit()
        return {"credential_id": credential_id}

    @app.post("/v1/credentials/{credential_id}/revoke", dependencies=[Depends(role("issuer"))])
    def revoke(credential_id: str, session: Session = Depends(db)):
        credential = credential_or_404(session, credential_id)
        credential.revoked = True
        audit(session, "revoked", credential_id)
        session.commit()
        return {"revoked": True}

    @app.get("/v1/wallet", dependencies=[Depends(role("holder"))])
    def wallet(session: Session = Depends(db)):
        credentials = session.scalars(select(Credential).where(Credential.subject == SUBJECT)).all()
        return [{"id": c.id, "revoked": c.revoked, "claims": decode_credential(c.token)} for c in credentials]

    @app.post("/v1/requests", dependencies=[Depends(role("verifier"))])
    def create_request(data: RequestInput, session: Session = Depends(db)):
        credential_or_404(session, data.credential_id)
        request_id = str(uuid.uuid4())
        session.add(ProofRequest(
            id=request_id, credential_id=data.credential_id, nonce=secrets.token_urlsafe(32),
            expires_at=int(time.time()) + 300,
        ))
        audit(session, "requested", request_id)
        session.commit()
        return {"request_id": request_id}

    @app.get("/v1/requests/{request_id}/preview", dependencies=[Depends(role("holder"))])
    def preview(request_id: str, session: Session = Depends(db)):
        proof_request = request_or_404(session, request_id)
        if proof_request.expires_at <= time.time() or proof_request.consumed or proof_request.presentation:
            raise HTTPException(400, "Request is not awaiting consent")
        credential = credential_or_404(session, proof_request.credential_id)
        return {"audience": AUDIENCE, "disclosure": decode_credential(credential.token), "selective_disclosure": False}

    @app.post("/v1/requests/{request_id}/approve", dependencies=[Depends(role("holder"))])
    def approve(request_id: str, session: Session = Depends(db)):
        proof_request = request_or_404(session, request_id)
        now = int(time.time())
        if proof_request.expires_at <= now or proof_request.consumed or proof_request.presentation:
            raise HTTPException(400, "Request is not awaiting consent")
        credential = credential_or_404(session, proof_request.credential_id)
        decode_credential(credential.token)
        presentation = jwt.encode({
            "iss": SUBJECT, "sub": SUBJECT, "aud": AUDIENCE, "iat": now,
            "nbf": now, "exp": proof_request.expires_at, "jti": request_id,
            "nonce": proof_request.nonce, "credential": credential.token,
        }, app.state.settings.holder_key, algorithm="EdDSA")
        result = session.execute(
            update(ProofRequest).where(
                ProofRequest.id == request_id, ProofRequest.presentation.is_(None),
                ProofRequest.consumed.is_(False), ProofRequest.expires_at > now,
            ).values(presentation=presentation)
        )
        if result.rowcount != 1:
            session.rollback()
            raise HTTPException(409, "Request is no longer awaiting consent")
        audit(session, "approved", request_id)
        session.commit()
        return {"approved": True}

    @app.post("/v1/requests/{request_id}/verify", dependencies=[Depends(role("verifier"))])
    def verify(request_id: str, session: Session = Depends(db)):
        proof_request = request_or_404(session, request_id)
        now = int(time.time())
        if proof_request.consumed or not proof_request.presentation or proof_request.expires_at <= now:
            raise HTTPException(400, "Request unavailable, expired, or already verified")
        try:
            presentation = jwt.decode(
                proof_request.presentation, app.state.settings.holder_key.public_key(),
                algorithms=["EdDSA"], audience=AUDIENCE, issuer=SUBJECT, subject=SUBJECT,
                options={"require": ["iss", "sub", "aud", "iat", "nbf", "exp", "jti", "nonce", "credential"]},
            )
            if (presentation["jti"] != request_id or not isinstance(presentation["nonce"], str)
                    or not hmac.compare_digest(presentation["nonce"], proof_request.nonce)
                    or not isinstance(presentation["credential"], str)):
                raise ValueError("Invalid presentation binding")
        except (jwt.InvalidTokenError, ValueError, TypeError) as exc:
            raise HTTPException(400, "Presentation verification failed") from exc
        credential = credential_or_404(session, proof_request.credential_id)
        claims = decode_credential(presentation["credential"])
        if (claims["jti"] != credential.id or credential.subject != SUBJECT or credential.revoked
                or not hmac.compare_digest(presentation["credential"], credential.token)):
            raise HTTPException(400, "Credential status or binding verification failed")
        result = session.execute(
            update(ProofRequest).where(
                ProofRequest.id == request_id, ProofRequest.consumed.is_(False),
                ProofRequest.expires_at > int(time.time()), ProofRequest.presentation == proof_request.presentation,
                select(Credential.id).where(
                    Credential.id == credential.id, Credential.revoked.is_(False),
                    Credential.token == presentation["credential"], Credential.subject == SUBJECT,
                ).exists(),
            ).values(consumed=True)
        )
        if result.rowcount != 1:
            session.rollback()
            raise HTTPException(409, "Request already consumed")
        audit(session, "verified", request_id)
        session.commit()
        return {"verified": True, "claims": claims["vc"]["credentialSubject"],
                "notice": "Synthetic demo verification only; not an eligibility decision."}

    return app


app = create_app()
