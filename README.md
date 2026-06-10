# ✉️ AI Email Generator

A full-stack app that turns a short prompt + a chosen tone into a complete,
ready-to-send email using an LLM. Built with **FastAPI** (backend) and
**Next.js + Tailwind CSS** (frontend), with a **pluggable multi-provider** AI
layer (OpenAI, Anthropic/Claude, Gemini, OpenRouter).

---

## ✨ Features

**Core**
- **Chat-style interface** with a sidebar (settings + history) and a message thread
- Prompt input + tone selector (Professional / Friendly / Formal / Casual)
- AI-generated email with **subject line + body**
- Responsive UI with loading and error states
- Clean, layered project structure

**Bonus features included**
- 🔌 **Multiple AI provider support** — switch models from the sidebar
- 🔑 **In-app API key entry** — if a provider has no key in `.env`, paste one
  directly in the sidebar (stored in your browser, sent per-request)
- 📋 **Copy-to-clipboard** on every generated email
- 🏷️ **Subject-line generation** (separate from body)
- ⚡ **Streaming responses** (token-by-token via Server-Sent Events)
- 🕘 **Email history** (stored in SQLite, click any item to re-open)

---

## 🧱 Project Structure

```
AI/
├── backend/                  # FastAPI app
│   ├── app/
│   │   ├── main.py           # API routes (generate, stream, history, providers)
│   │   ├── config.py         # env/.env settings
│   │   ├── schemas.py        # request/response models
│   │   ├── prompts.py        # tone-aware prompt builder
│   │   ├── parsing.py        # extracts subject/body from model output
│   │   ├── db.py             # SQLite history store
│   │   └── providers/        # 🔌 pluggable AI providers
│   │       ├── base.py       # LLMProvider abstract base + ProviderError
│   │       ├── registry.py   # provider registry / manager
│   │       ├── openai_provider.py     # OpenAI + OpenRouter
│   │       ├── anthropic_provider.py  # Claude
│   │       └── gemini_provider.py     # Gemini
│   ├── requirements.txt
│   └── .env.example
└── frontend/                 # Next.js + Tailwind UI
    ├── app/page.tsx          # chat orchestrator (state + streaming)
    ├── components/
    │   ├── Sidebar.tsx       # settings, per-provider key entry, history
    │   ├── Composer.tsx      # prompt box + tone + send
    │   └── ChatMessage.tsx   # user/assistant bubbles + copy button
    ├── lib/api.ts            # API client, SSE reader, key storage
    └── .env.local.example
```

---

## 🚀 Setup

### 1. Backend (FastAPI)

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt

# Configure keys
copy .env.example .env        # Windows
# cp .env.example .env        # macOS/Linux
```

Open `backend/.env` and set **at least one** provider key, plus the default:

```env
DEFAULT_PROVIDER=openai
OPENAI_API_KEY=sk-...
```

> 💡 You can skip the `.env` key entirely and instead paste a key into the
> **sidebar → Settings** in the running app. Whichever provider lacks an `.env`
> key will show a key field; the key is stored in your browser and sent with
> each request.

Run it:

```bash
uvicorn app.main:app --reload --port 8000
```

API is now at <http://localhost:8000> (docs at `/docs`).

### 2. Frontend (Next.js)

```bash
cd frontend
npm install

copy .env.local.example .env.local   # Windows
# cp .env.local.example .env.local    # macOS/Linux

npm run dev
```

Open <http://localhost:3000>.

---

## 🔌 Adding a New AI Provider (the pluggable part)

1. Create `backend/app/providers/yourprovider.py` with a class that subclasses
   `LLMProvider` and implements `generate()` and `stream()`.
2. Register it with one line in `registry.py`'s `build_providers()`.
3. Add its key/model fields to `config.py` and `.env.example`.

The UI, endpoints, and history work automatically — nothing else changes.

---

## 📡 API Reference

| Method | Endpoint                | Description                              |
|--------|-------------------------|------------------------------------------|
| GET    | `/api/health`           | Health check + default provider          |
| GET    | `/api/providers`        | List providers and whether each has a key |
| POST   | `/api/generate`         | Generate an email (JSON response)        |
| POST   | `/api/generate/stream`  | Generate with SSE streaming              |
| GET    | `/api/history`          | Recent generated emails                  |
| DELETE | `/api/history`          | Clear history                            |

**Generate request body:**
```json
{ "prompt": "Write a follow-up email after an interview",
  "tone": "professional",
  "provider": "openai" }
```

---

## 🛠️ Tech Stack

- **Backend:** FastAPI, httpx (async), Pydantic, SQLite
- **Frontend:** Next.js 14 (App Router), React 18, Tailwind CSS, TypeScript
- **AI:** OpenAI / Anthropic (Claude) / Gemini / OpenRouter

---

## 📝 Notes

- You only need **one** provider key to run the app.
- History is stored locally in `backend/history.db` (auto-created).
- Error handling: provider/network failures surface as clean messages in the UI
  and proper HTTP status codes from the API.
