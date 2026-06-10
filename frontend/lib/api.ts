export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000";

export type Tone = "professional" | "friendly" | "formal" | "casual";

export interface ProviderInfo {
  name: string;
  model: string;
  configured: boolean;
}

/**
 * Fallback catalog so the model dropdown always renders, even if the backend
 * is unreachable. Real models / configured-status are filled in from
 * /api/providers when it responds.
 */
export const DEFAULT_PROVIDERS: ProviderInfo[] = [
  { name: "openai", model: "gpt-4o-mini", configured: false },
  { name: "anthropic", model: "claude-haiku-4-5-20251001", configured: false },
  { name: "gemini", model: "gemini-1.5-flash", configured: false },
  { name: "openrouter", model: "openai/gpt-4o-mini", configured: false },
];

export interface GenerateResult {
  subject: string;
  body: string;
  provider: string;
  model: string;
}

export interface HistoryItem extends GenerateResult {
  id: number;
  prompt: string;
  tone: string;
  created_at: string;
}

/* ----------------------------- key storage ----------------------------- */

const KEYS_STORAGE = "ai_email_llm_keys";

export function loadKeys(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(KEYS_STORAGE) || "{}");
  } catch {
    return {};
  }
}

export function saveKey(provider: string, key: string): Record<string, string> {
  const keys = loadKeys();
  if (key.trim()) keys[provider] = key.trim();
  else delete keys[provider];
  localStorage.setItem(KEYS_STORAGE, JSON.stringify(keys));
  return keys;
}

/* ------------------------------ requests ------------------------------- */

export async function fetchProviders(): Promise<ProviderInfo[]> {
  const res = await fetch(`${API_BASE}/api/providers`);
  if (!res.ok) throw new Error("Could not load providers");
  return res.json();
}

export async function fetchHistory(): Promise<HistoryItem[]> {
  const res = await fetch(`${API_BASE}/api/history`);
  if (!res.ok) throw new Error("Could not load history");
  return res.json();
}

export async function clearHistory(): Promise<void> {
  await fetch(`${API_BASE}/api/history`, { method: "DELETE" });
}

export interface GenerateInput {
  prompt: string;
  tone: Tone;
  provider: string;
  api_key?: string;
}

/**
 * Stream a generation over SSE. Calls onChunk for each text delta and
 * onDone with the final parsed email. Throws on provider/network error.
 */
export async function streamGenerate(
  input: GenerateInput,
  onChunk: (text: string) => void,
  onDone: (result: GenerateResult) => void,
): Promise<void> {
  const res = await fetch(`${API_BASE}/api/generate/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  if (!res.ok || !res.body) {
    let detail = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      detail = data.detail || detail;
    } catch {
      /* keep default */
    }
    throw new Error(detail);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const events = buffer.split("\n\n");
    buffer = events.pop() ?? "";

    for (const evt of events) {
      const line = evt.trim();
      if (!line.startsWith("data: ")) continue;
      const payload = JSON.parse(line.slice("data: ".length));

      if (payload.type === "chunk") onChunk(payload.text);
      else if (payload.type === "done") onDone(payload as GenerateResult);
      else if (payload.type === "error") throw new Error(payload.detail);
    }
  }
}
