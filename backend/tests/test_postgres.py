"""Runs against a dedicated PostgreSQL CI service, never a production database."""
import os
import uuid
import pytest
from cryptography.fernet import Fernet
from fastapi import HTTPException
from healthtrust.config import Config
from healthtrust.auth import Principal
from healthtrust.store import Base, Store


@pytest.mark.skipif(not os.getenv("TEST_DATABASE_URL"), reason="Dedicated PostgreSQL test URL not configured")
def test_postgres_isolation_encryption_and_concurrent_cas():
    store = Store(Config(database_url=os.environ["TEST_DATABASE_URL"], encryption_key=Fernet.generate_key().decode(), auth_public_key="unused"))
    Base.metadata.create_all(store.engine)
    p = Principal(str(uuid.uuid4()), "holder", frozenset({"holder"}))
    other = Principal(str(uuid.uuid4()), "holder", frozenset({"holder"}))
    with store.sessions() as first, store.sessions() as second:
        id = store.put(first, p, "request", {"state": "pending", "sensitive": "synthetic-only"})
        first.commit()
        row1, _ = store.get(first, p, "request", id)
        row2, _ = store.get(second, p, "request", id)
        assert "synthetic-only" not in row1.ciphertext
        with pytest.raises(HTTPException): store.get(second, other, "request", id)
        store.change(first, row1, {"state": "consumed"}); first.commit()
        with pytest.raises(HTTPException) as exc: store.change(second, row2, {"state": "consumed"})
        assert exc.value.status_code == 409
        second.rollback()
        row, value = store.get(second, p, "request", id)
        assert value["state"] == "consumed"
        second.delete(row); second.commit()
    store.engine.dispose()
