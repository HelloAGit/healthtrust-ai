from typing import Literal
from pydantic import BaseModel, ConfigDict, Field


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class SyntheticCredential(Strict):
    synthetic: Literal[True]
    category: Literal["professional-registration", "specialist-qualification", "mandatory-training", "professional-insurance"]
    registrationStatus: Literal["active", "inactive"] = "active"
    specialty: Literal["Cardiology", "Nursing", "Radiology"] = "Cardiology"
    training: Literal["BLS", "ALS", "Safeguarding"] = "BLS"
    insurance: Literal["covered", "expired"] = "covered"
    valid_days: int = Field(default=90, ge=1, le=365)

    def attributes(self):
        return {"synthetic": "true", "category": self.category, "registrationStatus": self.registrationStatus,
                "specialty": self.specialty, "training": self.training, "insurance": self.insurance}


class DraftInput(Strict):
    holder_subject: str = Field(min_length=1, max_length=200)
    credential: SyntheticCredential


class IssueInput(Strict):
    holder_id: str = Field(pattern=r"^did:ccd:testnet:pkc:[0-9a-f]{64}$")


class ProofInput(Strict):
    holder_subject: str = Field(min_length=1, max_length=200)
    purpose: Literal["synthetic-credential-check"] = "synthetic-credential-check"
    category: Literal["professional-registration", "specialist-qualification", "mandatory-training", "professional-insurance"]
    reveal_specialty: bool = False


class ConsentInput(Strict):
    consent: Literal[True]
    presentation: dict


class PolicyInput(Strict):
    request_id: str


class RegistryInput(Strict):
    sender: str = Field(pattern=r"^[1-9A-HJ-NP-Za-km-z]{50}$")
    agent_uri: str = Field(pattern=r"^https://", max_length=500)


class RegistryCheck(Strict):
    token_id: str = Field(pattern=r"^[0-9]{1,20}$")
    owner_account: str = Field(pattern=r"^[1-9A-HJ-NP-Za-km-z]{50}$")


class AnchorInput(Strict):
    transaction_hash: str = Field(pattern=r"^[0-9a-f]{64}$")
