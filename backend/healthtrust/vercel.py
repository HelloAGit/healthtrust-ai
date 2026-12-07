"""Private Vercel service. No local keys or ephemeral SQLite in hosted mode."""
import os
from fastapi import FastAPI
from fastapi.responses import JSONResponse
from .api import create_app


def create_vercel_app():
    required = ["PLATFORM_DATABASE_URL", "STORAGE_ENCRYPTION_KEY", "AUTH_ISSUER", "AUTH_AUDIENCE", "PUBLIC_API_URL"]
    missing = [key for key in required if not os.getenv(key)]
    if not os.getenv("AUTH_PUBLIC_KEY_PEM"):
        missing.append("AUTH_PUBLIC_KEY_PEM")
    database = os.getenv("PLATFORM_DATABASE_URL", "")
    if database and not database.startswith("postgresql+psycopg://"):
        missing.append("POSTGRESQL_DATABASE_REQUIRED")
    if not missing:
        return create_app()

    setup = FastAPI(title="HealthTrust deployment setup", docs_url=None, redoc_url=None, openapi_url=None)
    status = {"mode": "setup-required", "network": "testnet", "synthetic_only": True,
              "live_calls_enabled": False, "payments": "disabled", "missing_configuration": sorted(missing),
              "notice": "HTTPS workspace deployed. Configure hosted PostgreSQL, encryption and identity before credential operations."}

    @setup.get("/health")
    def health():
        return {"status": "setup-required", **status}

    @setup.api_route("/{path:path}", methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"])
    def unavailable(path: str):
        return JSONResponse({"detail": status["notice"], **status}, status_code=503,
                            headers={"Cache-Control": "no-store"})
    return setup


app = create_vercel_app()
