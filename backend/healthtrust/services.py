"""Deterministic application services shared by REST, MCP and A2A."""
import re
import secrets
import time
from datetime import datetime, timedelta, timezone
from fastapi import HTTPException
from .models import DraftInput, IssueInput, ProofInput, ConsentInput
from .store import canonical, digest

HEX64 = re.compile(r"^[0-9a-f]{64}$")


class Services:
    def __init__(self, config, store, concordium):
        self.config, self.store, self.chain = config, store, concordium

    def issuer(self):
        if not re.fullmatch(r"did:ccd:testnet:sci:\d+:\d+/issuer/?", self.config.issuer_did):
            raise HTTPException(503, "Testnet issuer registry is not configured")
        return self.config.issuer_did

    def draft(self, s, p, data: DraftInput):
        p.require("issuer")
        issuer = self.issuer()
        if not self.config.schema_url.startswith("https://") or not self.config.metadata_url.startswith("https://"):
            raise HTTPException(503, "Public synthetic credential schema and metadata URLs required")
        now = datetime.now(timezone.utc)
        attributes = data.credential.attributes()
        value = {"holder_subject": data.holder_subject, "state": "draft", "attributes": attributes,
                 "validFrom": now.isoformat(), "validUntil": (now + timedelta(days=data.credential.valid_days)).isoformat()}
        id = self.store.put(s, p, "credential", value)
        self.store.audit(s, p, "credential.drafted", id)
        return {"id": id, **value, "wallet_credential": {"$schema": "https://json-schema.org/draft/2020-12/schema",
            "type": ["VerifiableCredential", "ConcordiumVerifiableCredential", "SyntheticHealthcareCredential"],
            "issuer": issuer, "issuanceDate": value["validFrom"], "credentialSubject": {"attributes": attributes},
            "credentialSchema": {"id": self.config.schema_url, "type": "JsonSchema2023"}},
            "metadataUrl": {"url": self.config.metadata_url}, "network": "testnet"}

    def issue(self, s, p, id, data: IssueInput):
        p.require("holder")
        if hasattr(self.chain, "enabled"):
            self.chain.enabled()
        row, value = self.store.get(s, p, "credential", id)
        if value["holder_subject"] != p.subject:
            raise HTTPException(404, "Record not found")
        if value["state"] != "draft":
            raise HTTPException(409, "Credential already submitted; reconcile status rather than reissue")
        # Reserve before an external non-idempotent submission. Uncertain outcomes must never auto-retry.
        value.update(state="issuing", holder_id=data.holder_id)
        self.store.change(s, row, value)
        self.store.audit(s, p, "credential.issuing", id)
        s.commit()
        try:
            result = self.chain.issue({"validFrom": value["validFrom"], "validUntil": value["validUntil"],
                "holderRevocable": True, "credentialSubject": {"id": data.holder_id, "attributes": value["attributes"]},
                "metadataUrl": {"url": self.config.metadata_url}})
            credential = result["credential"]
            if (not HEX64.fullmatch(result["txHash"]) or credential["issuer"].rstrip("/") != self.issuer().rstrip("/")
                    or credential["credentialSubject"]["id"] != data.holder_id
                    or credential["credentialSubject"]["attributes"] != value["attributes"]):
                raise ValueError("Issuer response mismatch")
        except (HTTPException, KeyError, ValueError, TypeError):
            row, value = self.store.get(s, p, "credential", id)
            value["state"] = "submission-unknown"
            self.store.change(s, row, value)
            self.store.audit(s, p, "credential.submission-unknown", id)
            s.commit()
            raise HTTPException(503, "Issuer unavailable or response invalid; reconcile before retry")
        row, value = self.store.get(s, p, "credential", id)
        value.update(state="submitted", tx_hash=result["txHash"])
        self.store.change(s, row, value)
        self.store.audit(s, p, "credential.submitted", id)
        # Credential randomness is returned directly to wallet, never persisted or logged.
        return result

    def status(self, s, p, id):
        p.require("holder", "issuer")
        row, value = self.store.get(s, p, "credential", id)
        if "issuer" not in p.roles and value["holder_subject"] != p.subject:
            raise HTTPException(404, "Record not found")
        if not value.get("tx_hash"):
            return {"state": value["state"], "finalized": False}
        evidence = self.chain.status(value["tx_hash"])
        if evidence.get("status") == "finalized":
            if not HEX64.fullmatch(evidence.get("block", "")) or type(evidence.get("success")) is not bool:
                raise HTTPException(502, "Invalid finality evidence")
            value.update(state="finalized" if evidence["success"] else "rejected", finality=evidence)
            self.store.change(s, row, value)
        return {"state": value["state"], "transaction_hash": value["tx_hash"], "evidence": evidence,
                "network": "testnet", "source": "operator-managed-issuer-node"}

    def request(self, s, p, data: ProofInput):
        p.require("verifier")
        issuer = self.issuer()
        statement = [{"type": "AttributeInSet", "attributeTag": "synthetic", "set": ["true"]},
                     {"type": "AttributeInSet", "attributeTag": "category", "set": [data.category]}]
        key, expected = {"professional-registration": ("registrationStatus", "active"),
            "specialist-qualification": ("specialty", "Cardiology"), "mandatory-training": ("training", "BLS"),
            "professional-insurance": ("insurance", "covered")}[data.category]
        statement.append({"type": "AttributeInSet", "attributeTag": key, "set": [expected]})
        if data.reveal_specialty and key != "specialty":
            statement.append({"type": "RevealAttribute", "attributeTag": "specialty"})
        value = {"holder_subject": data.holder_subject, "verifier_subject": p.subject, "purpose": data.purpose,
                 "issuer": issuer, "statement": statement, "challenge": secrets.token_hex(32),
                 "expires_at": int(time.time()) + 300, "state": "awaiting-consent"}
        id = self.store.put(s, p, "request", value)
        self.store.audit(s, p, "proof.requested", id)
        return {"id": id, **value, "network": "testnet"}

    def preview(self, s, p, id):
        p.require("holder")
        _, value = self.store.get(s, p, "request", id)
        if value["holder_subject"] != p.subject:
            raise HTTPException(404, "Record not found")
        self.pending(value)
        return {"id": id, **value, "notice": "Wallet asks for explicit consent. Membership proofs hide attribute values; reveal statements disclose their value."}

    @staticmethod
    def pending(value):
        if value["state"] != "awaiting-consent" or value["expires_at"] <= time.time():
            raise HTTPException(409, "Request expired or consumed")

    def verify(self, s, p, id, data: ConsentInput):
        self.preview(s, p, id)
        row, value = self.store.get(s, p, "request", id)
        presentation = data.presentation
        if len(canonical(presentation)) > 150_000:
            raise HTTPException(413, "Proof too large")
        if presentation.get("presentationContext") != value["challenge"]:
            raise HTTPException(400, "Challenge mismatch")
        evidence = self.chain.verify(presentation)
        try:
            statements = evidence["credentialStatements"]
            if (evidence["challenge"] != value["challenge"] or not HEX64.fullmatch(evidence["block"])
                    or len(statements) != 1 or statements[0]["statement"] != value["statement"]):
                raise ValueError("Statement mismatch")
            # Only credentials from the configured trusted registry are accepted.
            registry = value["issuer"].split("/issuer")[0]
            if not re.fullmatch(re.escape(registry) + r"/credentialEntry/[0-9a-f]{64}", statements[0]["id"]):
                raise ValueError("Untrusted credential registry")
            timestamp = datetime.fromisoformat(evidence["blockTime"].replace("Z", "+00:00"))
            if timestamp.tzinfo is None:
                raise ValueError("Timezone required")
            block_time = timestamp.timestamp()
            if abs(time.time() - block_time) > 300:
                raise ValueError("Stale status evidence")
        except (KeyError, ValueError, TypeError, IndexError):
            raise HTTPException(400, "Verifier evidence does not satisfy this request")
        # Re-read expiry after the external verifier returns, then atomically consume.
        self.pending(value)
        value.update(state="verified", consent_at=int(time.time()), verified_at=int(time.time()),
            evidence=evidence, presentation_hash=digest(presentation), proof_system="Concordium-Web3-ID")
        self.store.change(s, row, value)
        self.store.audit(s, p, "proof.verified", id)
        return {"id": id, "verified": True, "network": "testnet", "evidence": evidence,
                "notice": "Cryptographic credential check only. Human review required for workforce decisions."}

    def policy(self, s, p, id):
        p.require("verifier")
        _, value = self.store.get(s, p, "request", id)
        if value["verifier_subject"] != p.subject:
            raise HTTPException(404, "Record not found")
        satisfied = value["state"] == "verified" and value["expires_at"] > time.time()
        result = {"policy": "synthetic-credential-check/v1", "technical_checks_satisfied": satisfied,
                  "human_review_required": True, "eligibility_decision": None,
                  "reason": "Verified predicates with fresh evidence" if satisfied else "Missing, expired or unverified proof"}
        self.store.audit(s, p, "policy.evaluated", id, "satisfied" if satisfied else "unsatisfied")
        return result
