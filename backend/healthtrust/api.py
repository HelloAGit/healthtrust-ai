import hashlib
import json
import time
from collections import defaultdict, deque
from contextlib import asynccontextmanager
from threading import Lock
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from pydantic import ValidationError
from .agents import AGENTS, card, card_bytes
from .auth import authenticate
from .config import Config
from .concordium import Concordium
from .models import DraftInput, IssueInput, ProofInput, ConsentInput, PolicyInput, RegistryInput
from .services import Services
from .store import Store


def create_app(config=None, chain=None):
    @asynccontextmanager
    async def lifespan(app):
        cfg = config or Config.from_env()
        app.state.config = cfg
        app.state.store = Store(cfg)
        app.state.services = Services(cfg, app.state.store, chain or Concordium(cfg))
        yield
        app.state.store.engine.dispose()

    app = FastAPI(title="HealthTrust Testnet platform", version="0.2.0", lifespan=lifespan)
    app.add_middleware(CORSMiddleware, allow_origins=[config.origin if config else "http://localhost:3000"],
        allow_methods=["GET", "POST"], allow_headers=["Authorization", "Content-Type", "MCP-Protocol-Version"])
    buckets = defaultdict(deque)
    lock = Lock()

    @app.middleware("http")
    async def limits(request, call_next):
        # Bound unauthenticated work as well as requests from each verified principal.
        address = request.client.host if request.client else "unknown"
        now = time.monotonic()
        with lock:
            bucket = buckets[address]
            while bucket and bucket[0] < now - 60:
                bucket.popleft()
            if len(bucket) >= app.state.config.rate_limit:
                return JSONResponse({"detail": "Rate limit exceeded"}, 429, headers={"Retry-After": "60"})
            bucket.append(now)
            if len(buckets) > 10000:
                for key in list(buckets):
                    if not buckets[key] or buckets[key][-1] < now - 60:
                        del buckets[key]
        # Read streaming bodies with an actual byte bound, not only Content-Length.
        if request.method == "POST":
            body = bytearray()
            async for chunk in request.stream():
                body.extend(chunk)
                if len(body) > 200_000:
                    return JSONResponse({"detail": "Request too large"}, 413)
            request._body = bytes(body)
        response = await call_next(request)
        response.headers["Cache-Control"] = "no-store"
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "no-referrer"
        return response

    @app.exception_handler(RequestValidationError)
    async def validation(request, exc):
        return JSONResponse({"detail": "Invalid structured request"}, 422)

    def principal(request: Request):
        return authenticate(app.state.config, request.headers.get("authorization"))

    def session():
        with app.state.store.sessions() as s:
            yield s

    @app.get("/health")
    def health():
        return {"status": "ok", "mode": "synthetic-only", "network": "testnet",
                "live_calls_enabled": app.state.config.live_enabled, "payments": "disabled"}

    @app.get("/v2/overview")
    def overview(p=Depends(principal), s=Depends(session)):
        store = app.state.store
        credentials = store.list(s, p, "credential") if "issuer" in p.roles else [
            x for x in store.list(s, p, "credential") if x["holder_subject"] == p.subject]
        requests = [x for x in store.list(s, p, "request") if p.subject in (x["holder_subject"], x["verifier_subject"])]
        return {"tenant": p.tenant, "subject": p.subject, "roles": sorted(p.roles), "network": "testnet",
            "credentials": credentials, "requests": requests, "agents": [card(app.state.config, a) for a in AGENTS],
            "registered_agents": 0, "payments": {"enabled": False, "reason": "Optional x402 transport is not configured"}}

    @app.post("/v2/credentials/drafts")
    def draft(data: DraftInput, p=Depends(principal), s=Depends(session)):
        result = app.state.services.draft(s, p, data); s.commit(); return result

    @app.post("/v2/credentials/{id}/issue")
    def issue(id: str, data: IssueInput, p=Depends(principal), s=Depends(session)):
        result = app.state.services.issue(s, p, id, data); s.commit(); return result

    @app.get("/v2/credentials/{id}/status")
    def status(id: str, p=Depends(principal), s=Depends(session)):
        result = app.state.services.status(s, p, id); s.commit(); return result

    @app.post("/v2/proof-requests")
    def proof_request(data: ProofInput, p=Depends(principal), s=Depends(session)):
        result = app.state.services.request(s, p, data); s.commit(); return result

    @app.get("/v2/proof-requests/{id}")
    def preview(id: str, p=Depends(principal), s=Depends(session)):
        return app.state.services.preview(s, p, id)

    @app.post("/v2/proof-requests/{id}/present")
    def present(id: str, data: ConsentInput, p=Depends(principal), s=Depends(session)):
        try:
            result = app.state.services.verify(s, p, id, data)
            s.commit(); return result
        except HTTPException as exc:
            s.rollback()
            app.state.store.audit(s, p, "proof.failed", id, str(exc.status_code))
            s.commit(); raise

    @app.post("/v2/policies/evaluate")
    def policy(data: PolicyInput, p=Depends(principal), s=Depends(session)):
        result = app.state.services.policy(s, p, data.request_id); s.commit(); return result

    @app.get("/v2/audit")
    def audit(p=Depends(principal), s=Depends(session)):
        p.require("auditor")
        return [{"id": x["id"], "commitment": x["commitment"], "action": x["event"]["action"],
                 "timestamp": x["event"]["timestamp"], "anchor": x["anchor"]} for x in app.state.store.list(s, p, "audit")]

    @app.post("/v2/audit/verify")
    def audit_verify(p=Depends(principal), s=Depends(session)):
        p.require("auditor"); return app.state.store.verify_audit(s, p)

    @app.post("/v2/payments")
    def payments(p=Depends(principal)):
        p.require("governor")
        raise HTTPException(501, "Optional x402 payments disabled; no funds can be spent")

    @app.get("/agents/{agent}/.well-known/agent-card.json")
    def agent_card(agent: str):
        if agent not in AGENTS: raise HTTPException(404, "Unknown agent")
        return card(app.state.config, agent)

    @app.get("/.well-known/agent-card.json")
    def discovery():
        return card(app.state.config, "verification")

    @app.get("/agents/{agent}/registration.json")
    def registration(agent: str):
        if agent not in AGENTS: raise HTTPException(404, "Unknown agent")
        return Response(card_bytes(app.state.config, agent), media_type="application/json")

    @app.get("/v2/registry/discover")
    def registry_discover(p=Depends(principal)):
        p.require("governor", "auditor"); return app.state.services.chain.registry()

    @app.post("/v2/registry/{agent}/prepare")
    def registry_prepare(agent: str, data: RegistryInput, p=Depends(principal)):
        p.require("governor")
        if agent not in AGENTS: raise HTTPException(404, "Unknown agent")
        expected_uri = f"{app.state.config.public_url}/agents/{agent}/registration.json"
        if data.agent_uri != expected_uri:
            raise HTTPException(400, "URI must reference this deployment's exact registration document")
        return app.state.services.chain.registry("build_register", {"sender": data.sender,
            "agent_uri": data.agent_uri, "metadata_hash_hex": hashlib.sha256(card_bytes(app.state.config, agent)).hexdigest()})

    from .transports import install_transports
    install_transports(app, principal, session)
    return app


app = create_app()
