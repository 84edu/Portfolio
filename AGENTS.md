# Project Rules: AI Portfolio Hub (`portfolio.mohandeszadeh.com`)

## 1. Project Overview & Goal
- **Repository:** `Portfolio`
- **Live URL:** `https://portfolio.mohandeszadeh.com` (linked from `https://mohandeszadeh.com`)
- **Audience:** HR, Recruiters, and CTOs evaluating practical AI Engineering & Full-Stack skills (Python, FastAPI, React, JavaScript, Prompt Engineering, Structured LLM Workflows and so on).
- **Language Policy:**
  - All user-facing UI text, explanations, and chat responses to the developer must be in **German** in du-style.
  - All source code, identifiers, comments, docstrings, commit messages, and technical logs must be in **English**.

## 2. Split-Hosting Architecture (Strict Constraint)
- **Frontend (`frontend/`):** Static SPA build (`React + Vite + Tailwind CSS`) deployed into the `/projekte` directory on **webgo Shared Hosting** (SSL enabled, PHP Advanced Security 8.3).
  - Do NOT assume a Node.js runtime or custom Nginx reverse proxy on webgo.
  - Use state-based view switching or hash routing (`#/...`) so page reloads never fail with 404 on Apache/webgo without custom rewrite dependencies.
  - Configure backend URL exclusively via `VITE_API_BASE_URL`.
- **Backend (`backend/`):** Lightweight **FastAPI** application packaged as a Docker container and deployed on **Google Cloud Run** (To-Do).
  - Must bind to `0.0.0.0` using the `PORT` environment variable (`${PORT:-8000}`).
  - Optimize dependencies and worker count for a strict **~256 MB RAM** memory footprint.
  - Configure `CORSMiddleware` to allow `https://portfolio.mohandeszadeh.com` and `http://localhost:5173`.

## 3. Stateless & GDPR-First Design
- **Zero Persistence:** No database (no SQLite, Postgres, Redis) and no server-side logging of user prompts or personal inputs.
- **Browser-Only State:** Active inputs, results, and multi-turn game states live strictly in React state / `sessionStorage` and reset on reload or explicit reset action.

## 4. The 5 Interactive Mini-Applications
All 5 tools must live in one unified Showcase Hub and share consistent UX and API patterns:
1. **HR-Tool (`POST /api/hr/check`):** Job posting & requirements analyzer detecting vague buzzwords, ambiguity, and bias risks, returning structured improvements.
2. **Content-Workflow (`POST /api/content/generate`):** Multi-step structured content draft generator (outline, formatting/validation, SEO & GEO optimization) from a topic or bullet points.
3. **Haushalts- & Abo-Kosten-Spiegel (`POST /api/costs/analyze`):** Expense/subscription analyzer categorizing fixed costs, calculating totals, and highlighting savings potential.
4. **Absurder Entscheidungs- oder Ausreden-Generator (`POST /api/excuses/generate`):** Entertaining rule- and LLM-assisted generator for witty everyday excuses/decisions.
5. **Mini-Story- / Rätsel-Spiel (`POST /api/story/turn`):** Interactive detective or "what-if" scenario strictly capped at **4–5 turns maximum** until a definitive ending is reached.

## 5. Mandatory Recruiter/CTO UX Features (Every Tool)
- **No Login Required:** Instant access to every tool.
- **"Beispiel laden" (Load Example) Button:** Must populate realistic German sample input AND immediately render a pre-computed sample output locally **without** triggering an LLM API call (zero cost, zero Cloud Run cold-start wait on first click).
- **"Under the Hood" Section:** Expandable panel/modal per tool explaining the tech stack, prompt/validation strategy, structured output schema, and cost/security guardrails.
- **Cold-Start Transparency:** Display a clear, friendly status message when an API request takes longer than 3 seconds (explaining Cloud Run scale-to-zero wake-up).

## 6. Cost Protection, LLM & Security Guardrails
- **Model Selection:** Use fast, low-cost Gemini Flash / Flash-Lite models configured via `GEMINI_MODEL` environment variable (never hardcode API keys or deprecated model IDs or other things in similar categories).
- **Input & Output Limits:**
  - Validate all request payloads via strict **Pydantic** models (`max_length` on strings, bounded list sizes, turn cap `1..5` on the story endpoint).
  - Enforce hard `max_output_tokens` and request timeouts on every LLM call.
- **Abuse Prevention:**
  - Implement IP-based rate limiting (`RATE_LIMIT_PER_MINUTE`) on all `/api/*` inference endpoints. API Endpoints are not allowed to be accessible directly.
  - Never expose raw stack traces, internal prompts, or API keys in HTTP error responses.
- **Secrets:** Keep `.env` out of Git; maintain `.env.example` with placeholder values only.

## 7. Implementation Workflow
- Build incrementally in clean, testable vertical slices (Foundation + Tool 1 first, then Tools 2–5).
- Keep modules small, typed, and separated into `routers/`, `schemas/`, `services/`, `security.py`, and `llm_client.py`.
- Keep `README.md` up to date with local setup instructions, Cloud Run deployment commands, and webgo `/portfolio` upload steps.
- Always develop based on TDD.