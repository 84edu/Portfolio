# AI Portfolio Hub (`portfolio.mohandeszadeh.com`)

Interactive AI Engineering & Full-Stack Showcase featuring five stateless, production-hardened mini-applications built with **FastAPI**, **Pydantic v2**, **Google Gemini**, **React**, **Vite**, and **Tailwind CSS**.

Live target: `https://portfolio.mohandeszadeh.com` (linked from `https://mohandeszadeh.com`).

---

## Architecture: Split-Hosting Setup

This project separates static delivery from serverless AI inference to minimize hosting costs while maintaining strict security and memory bounds:

1. **Frontend (`frontend/` -> webgo Shared Hosting `/projekte`):**
   - Pure static SPA build (`React + Vite + Tailwind CSS`) with relative asset paths (`base: './'`).
   - Uses hash-synced view switching (`#hr`, `#content`, `#costs`, `#excuses`, `#story`) so page reloads never trigger 404 errors on Apache/webgo without custom rewrite rules or a Node.js runtime.
   - Communicates with the backend exclusively via `VITE_API_BASE_URL`.
2. **Backend (`backend/` -> Google Cloud Run):**
   - Lightweight **FastAPI** container binding to `0.0.0.0` on `${PORT:-8000}`.
   - Single-worker async architecture tuned for a **~256 MB RAM** footprint and rapid scale-to-zero cold starts.
   - Strict `CORSMiddleware` + origin/client header verification, sliding-window IP rate limiting, bounded Pydantic schemas, and hard LLM token/timeout limits.

---

## Stateless, GDPR-First & Cost Guardrails

- **Zero Persistence:** No database and zero server-side logging of user prompts or personal inputs.
- **Browser-Only State:** Active inputs and results live exclusively in React state / `sessionStorage` and can be cleared at any time.
- **Instant Zero-Cost Demo ("Beispiel laden"):** Every tool renders realistic pre-computed German sample data locally on first click without invoking the LLM API.
- **Abuse & Cost Protection:**
  - `MAX_INPUT_CHARS` & strict Pydantic request validation
  - `LLM_MAX_OUTPUT_TOKENS` & `LLM_TIMEOUT_SECONDS` on every Gemini API call
  - Sliding-window IP rate limiting (`RATE_LIMIT_PER_MINUTE`)
  - Direct endpoint access block (`Origin` + client header verification; OpenAPI docs disabled by default)
  - Sanitized error responses (no stack traces, internal prompts, or API keys)

---

## Showcase Mini-Applications

| # | Tool | Endpoint | Status |
|---|------|----------|--------|
| 1 | **HR-Tool: Stellenanzeigen- & Bias-Check** | `POST /api/hr/check` | Ready (Slice 1) |
| 2 | **Content-Workflow (SEO & GEO Drafts)** | `POST /api/content/generate` | Ready (Slice 2) |
| 3 | **Haushalts- & Abo-Kosten-Spiegel** | `POST /api/costs/analyze` | API Stub Ready |
| 4 | **Absurder Entscheidungs- & Ausreden-Generator** | `POST /api/excuses/generate` | API Stub Ready |
| 5 | **Mini-Story- / Rätsel-Spiel (max. 5 Züge)** | `POST /api/story/turn` | API Stub Ready |

---

## Local Development

### 1. Environment Configuration

Copy `.env.example` to `.env` in the repository root and set your `GEMINI_API_KEY`:

```powershell
Copy-Item .env.example .env
```

### 2. Backend (`backend/` with `.venv`)

Install dependencies into the local `.venv` virtual environment and launch FastAPI:

```powershell
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000 --reload
```

Run backend unit tests:

```powershell
.\.venv\Scripts\python.exe -m pytest backend/tests -v
```

### 3. Frontend (`frontend/`)

Install Node packages and start the Vite dev server (`http://localhost:5173`):

```powershell
cd frontend
npm install
npm run dev
```

---

## Deployment Overview

### Backend -> Google Cloud Run (~256 MB RAM)

```bash
gcloud run deploy portfolio-api \
  --source ./backend \
  --region europe-west1 \
  --platform managed \
  --memory 256Mi \
  --cpu 1 \
  --max-instances 3 \
  --allow-unauthenticated \
  --set-env-vars="GEMINI_MODEL=gemini-3.1-flash-lite,ALLOWED_ORIGINS=https://portfolio.mohandeszadeh.com,RATE_LIMIT_PER_MINUTE=10,MAX_INPUT_CHARS=4000"
```
*(Configure `GEMINI_API_KEY` via Secret Manager `--set-secrets=GEMINI_API_KEY=gemini-api-key:latest`.)*

### Frontend -> webgo Shared Hosting (`/projekte`)

1. Build the static bundle pointing to the Cloud Run service URL:
   ```powershell
   cd frontend
   $env:VITE_API_BASE_URL="https://<your-cloud-run-service>.a.run.app"
   npm run build
   ```
2. Upload the contents of `frontend/dist/` via SFTP into the `/projekte` directory mapped to `https://portfolio.mohandeszadeh.com`.
