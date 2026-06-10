"""Pydantic request/response models."""
from typing import Literal, Optional

from pydantic import BaseModel, Field

Tone = Literal["professional", "friendly", "formal", "casual"]


class GenerateRequest(BaseModel):
    prompt: str = Field(..., min_length=3, max_length=2000)
    tone: Tone = "professional"
    provider: Optional[str] = None  # override DEFAULT_PROVIDER per request
    api_key: Optional[str] = None  # runtime key when not configured in .env


class GenerateResponse(BaseModel):
    subject: str
    body: str
    provider: str
    model: str


class HistoryItem(BaseModel):
    id: int
    prompt: str
    tone: str
    subject: str
    body: str
    provider: str
    model: str
    created_at: str


class ProviderInfo(BaseModel):
    name: str
    model: str
    configured: bool
