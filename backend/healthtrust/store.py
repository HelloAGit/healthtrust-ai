"""Tenant-scoped encrypted records. Compare-and-swap prevents concurrent replay."""
import hashlib
import json
import secrets
import time
import uuid
from cryptography.fernet import Fernet, InvalidToken
from fastapi import HTTPException
from sqlalchemy import Integer, String, Text, create_engine, select, update
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker


def canonical(value) -> bytes:
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False, allow_nan=False).encode()


def digest(value) -> str:
    return hashlib.sha256(canonical(value)).hexdigest()


class Base(DeclarativeBase):
    pass


class Record(Base):
    __tablename__ = "platform_records"
    tenant: Mapped[str] = mapped_column(String(100), primary_key=True)
    kind: Mapped[str] = mapped_column(String(30), primary_key=True)
    id: Mapped[str] = mapped_column(String(100), primary_key=True)
    version: Mapped[int] = mapped_column(Integer, default=1)
    ciphertext: Mapped[str] = mapped_column(Text)


class Store:
    def __init__(self, config):
        self.cipher = Fernet(config.encryption_key.encode())
        self.engine = create_engine(config.database_url, pool_pre_ping=True,
            connect_args={"check_same_thread": False} if config.database_url.startswith("sqlite") else {})
        self.sessions = sessionmaker(self.engine, expire_on_commit=False)

    def encode(self, tenant, kind, id, data):
        return self.cipher.encrypt(canonical({"tenant": tenant, "kind": kind, "id": id, "data": data})).decode()

    def decode(self, row):
        try:
            value = json.loads(self.cipher.decrypt(row.ciphertext.encode()))
            if (value["tenant"], value["kind"], value["id"]) != (row.tenant, row.kind, row.id):
                raise ValueError("Record substitution")
            return value["data"]
        except (InvalidToken, ValueError, KeyError) as exc:
            raise HTTPException(409, "Record integrity failure") from exc

    def get(self, session, p, kind, id):
        row = session.get(Record, (p.tenant, kind, id), populate_existing=True)
        if row is None:
            raise HTTPException(404, "Record not found")
        return row, self.decode(row)

    def put(self, session, p, kind, data, id=None):
        id = id or str(uuid.uuid4())
        row = Record(tenant=p.tenant, kind=kind, id=id, ciphertext=self.encode(p.tenant, kind, id, data))
        session.add(row)
        session.flush()
        return id

    def change(self, session, row, data):
        result = session.execute(update(Record).where(
            Record.tenant == row.tenant, Record.kind == row.kind, Record.id == row.id,
            Record.version == row.version,
        ).values(version=row.version + 1, ciphertext=self.encode(row.tenant, row.kind, row.id, data)),
            execution_options={"synchronize_session": False})
        if result.rowcount != 1:
            raise HTTPException(409, "Concurrent modification; reload and retry")

    def list(self, session, p, kind):
        return [{"id": row.id, **self.decode(row)} for row in session.scalars(
            select(Record).where(Record.tenant == p.tenant, Record.kind == kind).order_by(Record.id))]

    def audit(self, session, p, action, object_id, outcome="recorded"):
        event = {"action": action, "object_id": object_id, "actor": p.subject,
                 "timestamp": int(time.time()), "outcome": outcome, "salt": secrets.token_hex(32)}
        commitment = digest({"domain": "healthtrust-audit-v1", "tenant": p.tenant, "event": event})
        self.put(session, p, "audit", {"event": event, "commitment": commitment, "anchor": None})

    def verify_audit(self, session, p):
        rows = self.list(session, p, "audit")
        return {"integrity_valid": all(x["commitment"] == digest({"domain": "healthtrust-audit-v1",
                "tenant": p.tenant, "event": x["event"]}) for x in rows),
                "count": len(rows), "on_chain_verified": False,
                "notice": "Local record integrity only. Deletion or database rollback needs an external checkpoint."}
