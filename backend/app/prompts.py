"""Tone-aware prompt construction for email generation."""

TONE_GUIDANCE = {
    "professional": "polished, clear, and businesslike. Confident but not stiff.",
    "friendly": "warm, approachable, and conversational while still respectful.",
    "formal": "highly formal, courteous, and traditional in structure and wording.",
    "casual": "relaxed and informal, like writing to a colleague you know well.",
}

SYSTEM_PROMPT = (
    "You are an expert email-writing assistant. You write complete, ready-to-send "
    "emails based on the user's request. Always return a fitting subject line and a "
    "well-structured body with an appropriate greeting and sign-off. Do not invent "
    "specific facts (names, dates, numbers) the user did not provide; use neutral "
    "placeholders like [Name] or [Date] when needed."
)

# We ask the model to return strict JSON so we can split subject and body reliably.
USER_TEMPLATE = (
    "Write an email for the following request:\n"
    '"""{prompt}"""\n\n'
    "Tone: the email must read as {tone_guidance}\n\n"
    "Respond with ONLY a JSON object on a single conceptual structure, exactly:\n"
    '{{"subject": "<subject line>", "body": "<full email body>"}}\n'
    "Do not wrap it in markdown code fences. Do not add any text before or after the JSON."
)


def build_messages(prompt: str, tone: str) -> tuple[str, str]:
    """Return (system_prompt, user_prompt)."""
    guidance = TONE_GUIDANCE.get(tone, TONE_GUIDANCE["professional"])
    user = USER_TEMPLATE.format(prompt=prompt.strip(), tone_guidance=guidance)
    return SYSTEM_PROMPT, user
