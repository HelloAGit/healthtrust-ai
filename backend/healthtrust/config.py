import os
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class Config:
    database_url: str
    encryption_key: str
    auth_public_key: str
    auth_issuer: str = "https://healthtrust.local"
    auth_audience: str = "healthtrust-api"
    origin: str = "http://localhost:3000"
    public_url: str = "http://localhost:8000"
    issuer_url: str = ""  # Private operator-managed Concordium issuer service.
    issuer_did: str = ""
    schema_url: str = ""
    metadata_url: str = ""
    live_enabled: bool = False
    rate_limit: int = 120
    chain_reader_url: str = "http://localhost:3000/api/chain"

    @classmethod
    def from_env(cls):
        return cls(
            database_url=os.environ["PLATFORM_DATABASE_URL"],
            encryption_key=os.environ["STORAGE_ENCRYPTION_KEY"],
            auth_public_key=os.getenv("AUTH_PUBLIC_KEY_PEM") or Path(os.environ["AUTH_PUBLIC_KEY_FILE"]).read_text(),
            auth_issuer=os.getenv("AUTH_ISSUER", "https://healthtrust.local"),
            auth_audience=os.getenv("AUTH_AUDIENCE", "healthtrust-api"),
            origin=os.getenv("FRONTEND_ORIGIN", "http://localhost:3000"),
            public_url=os.getenv("PUBLIC_API_URL", "http://localhost:8000"),
            issuer_url=os.getenv("WEB3ID_ISSUER_URL", ""),
            issuer_did=os.getenv("WEB3ID_ISSUER_DID", ""),
            schema_url=os.getenv("CREDENTIAL_SCHEMA_URL", ""),
            metadata_url=os.getenv("CREDENTIAL_METADATA_URL", ""),
            live_enabled=os.getenv("ENABLE_LIVE_TESTNET", "false") == "true",
            chain_reader_url=os.getenv("CHAIN_READER_URL", "http://localhost:3000/api/chain"),
        )
