"""AI Email Generator — FastAPI application."""
import json

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

from . import db
from .config import get_settings
from .parsing import parse_email
from .prompts import build_messages
from .providers.base import ProviderError
from .providers.registry import ProviderManager
from .schemas import GenerateRequest, GenerateResponse, HistoryItem, ProviderInfo

settings = get_settings()
manager = ProviderManager(settings)

app = FastAPI(title="AI Email Generator", version="1.0.0")

# Ensure the history table exists as soon as the app is imported (covers
# uvicorn, test clients, and serverless cold starts alike).
db.init_db()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin, "http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def _startup() -> None:
    db.init_db()


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok", "default_provider": manager.default}


@app.get("/api/providers", response_model=list[ProviderInfo])
def providers() -> list[dict]:
    return manager.list_info()


@app.post("/api/generate", response_model=GenerateResponse)
async def generate(req: GenerateRequest) -> GenerateResponse:
    provider = manager.get(req.provider, req.api_key)
    system, user = build_messages(req.prompt, req.tone)
    try:
        raw = await provider.generate(system, user)
    except ProviderError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message)

    subject, body = parse_email(raw)
    db.add_history(req.prompt, req.tone, subject, body, provider.name, provider.model)
    return GenerateResponse(
        subject=subject, body=body, provider=provider.name, model=provider.model
    )


@app.post("/api/generate/stream")
async def generate_stream(req: GenerateRequest) -> StreamingResponse:
    """Server-Sent Events stream.

    Emits {"type":"chunk","text":...} events while generating, then a final
    {"type":"done","subject":...,"body":...} event with the parsed result.
    """
    provider = manager.get(req.provider, req.api_key)
    system, user = build_messages(req.prompt, req.tone)

    async def event_source():
        collected: list[str] = []
        try:
            async for chunk in provider.stream(system, user):
                collected.append(chunk)
                yield _sse({"type": "chunk", "text": chunk})
        except ProviderError as exc:
            yield _sse({"type": "error", "detail": exc.message})
            return

        full = "".join(collected)
        subject, body = parse_email(full)
        db.add_history(req.prompt, req.tone, subject, body, provider.name, provider.model)
        yield _sse(
            {
                "type": "done",
                "subject": subject,
                "body": body,
                "provider": provider.name,
                "model": provider.model,
            }
        )

    return StreamingResponse(event_source(), media_type="text/event-stream")


@app.get("/api/history", response_model=list[HistoryItem])
def history(limit: int = 20) -> list[dict]:
    return db.list_history(limit)


@app.delete("/api/history")
def delete_history() -> dict:
    db.clear_history()
    return {"status": "cleared"}


def _sse(payload: dict) -> str:
    return f"data: {json.dumps(payload)}\n\n"
