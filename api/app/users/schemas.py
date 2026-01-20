"""User schemas for request/response validation."""

from pydantic import BaseModel


class UpdateConsentRequest(BaseModel):
    """Request schema for updating user consent."""

    consent_given: bool
