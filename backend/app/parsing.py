"""Helpers to extract subject + body from a model's text response."""
import json
import re


def parse_email(text: str) -> tuple[str, str]:
    """Best-effort extraction of (subject, body) from model output.

    The model is asked to return JSON, but we stay robust if it adds code
    fences or stray prose.
    """
    cleaned = text.strip()

    # Strip ```json ... ``` fences if present.
    fence = re.match(r"^```(?:json)?\s*(.*?)\s*```$", cleaned, re.DOTALL)
    if fence:
        cleaned = fence.group(1).strip()

    # Try direct JSON, then the first {...} block we can find.
    candidates = [cleaned]
    brace = re.search(r"\{.*\}", cleaned, re.DOTALL)
    if brace:
        candidates.append(brace.group(0))

    for candidate in candidates:
        try:
            data = json.loads(candidate)
            subject = str(data.get("subject", "")).strip()
            body = str(data.get("body", "")).strip()
            if body:
                return subject or "(no subject)", body
        except json.JSONDecodeError:
            continue

    # Fallback: treat the whole thing as the body, derive a subject line.
    first_line = cleaned.splitlines()[0] if cleaned else "Generated email"
    subject = re.sub(r"^subject:\s*", "", first_line, flags=re.IGNORECASE).strip()
    return (subject[:120] or "Generated email"), cleaned
