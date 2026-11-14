# job-scraper — Project Instructions

Address the user as "The Dragon". Use it naturally, not in every sentence.


## Tech Stack

- Python 3.11 (pinned via `python-version: "3.11"` in four of the five workflows; `hourly_resume_customization.yml` pins 3.10)
- LiteLLM (universal LLM proxy — 400+ providers); default model: `anthropic/claude-sonnet-4-5`
- Supabase (PostgreSQL + object storage) — tables: `jobs`, `base_resume`, `customized_resumes`; buckets: `resumes`, `personalized_resumes`
- Playwright (browser automation for LinkedIn scraping)
- Pydantic v2 (data validation in `models.py`)
- ReportLab (PDF generation), pdfplumber (PDF extraction)

## Run Commands

```bash
# Local dev (requires .env with secrets)
source .venv/bin/activate
python scraper.py               # scrape LinkedIn / JSearch / USAJobs
python score_jobs.py            # score unscored jobs against base resume
python job_manager.py           # expire stale jobs, soft-delete old ones
python custom_resume_generator.py  # generate tailored PDFs for top matches
python resume_parser.py         # re-parse resume from Supabase storage

# Install (first time)
pip install -r requirements.txt
playwright install
```

No test suite exists — manual runs and GitHub Actions logs are the verification path.

## GitHub Actions Workflows

All five workflows use `workflow_dispatch` only (no cron in YAML). Scheduling is handled by Claude Code routines that call `gh workflow run <name>` on a cron.

| Workflow file | Script triggered | Schedule |
|---|---|---|
| `scrape_jobs.yml` | `scraper.py` | 6:00 AM daily |
| `score_jobs.yml` | `score_jobs.py` | every 4 h |
| `hourly_resume_customization.yml` | `custom_resume_generator.py` | every 6 h |
| `job_manager.yml` | `job_manager.py` | 1:00 PM daily |
| `parse_resume.yml` | `resume_parser.py` | manual only |

## Relationship to Job Search Repo

The Job Search repo (`../Job Search/backend/`) forks this pipeline — they are not auto-synced; this repo is canonical.

## Key Directory Structure

```
config.py          — ALL user-editable settings (search queries, LLM model, rate limits)
llm_client.py      — LiteLLM wrapper with token-bucket rate limiter + exponential backoff
models.py          — Pydantic models shared across scripts
supabase_utils.py  — All DB reads/writes; never access supabase client directly elsewhere
scraper.py         — LinkedIn (Playwright) + JSearch (HTTP) + USAJobs + CareersFuture scrapers
score_jobs.py      — LLM scoring pipeline; reads base_resume, writes score to jobs table
custom_resume_generator.py — LLM resume tailoring; writes PDF to Supabase storage
job_manager.py     — Expiry, active-check, and soft-delete logic
supabase_setup/init.sql — Source of truth for DB schema; re-run to reset
docs/ARCHITECTURE.md — Full system diagram (scheduling → GitHub Actions → Supabase)
```

## Environment Variables (names only)

Required in `.env` locally or as GitHub Actions secrets:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `LLM_API_KEY` (also accepted: `GEMINI_API_KEY`, `GEMINI_FIRST_API_KEY`)
- `JSEARCH_API_KEY`
- `USAJOBS_API_KEY`
- `USAJOBS_API_EMAIL` (sent as User-Agent header — required by USAJobs API)
- `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GROQ_API_KEY` (optional; provider-specific)

## Project-Specific Conventions

- **All configuration lives in `config.py`.** Do not hardcode search queries, LLM models, rate limits, or Supabase table names anywhere else.
- **LLM calls go through `llm_client.primary_client.generate_content()`** — never call `litellm.completion()` directly from scripts.
- **Supabase access goes through `supabase_utils.py`** — never instantiate the Supabase client in individual scripts.
- **LiteLLM model names use provider-prefix format:** `anthropic/claude-sonnet-4-5`, `openai/gpt-4o-mini`, `groq/llama-3.3-70b-versatile`.
- Resume PDF in storage must be named exactly `resume.pdf` (bucket: `resumes`).

## Known Gotchas

- **LinkedIn scraping uses Playwright + rotating user agents** (`user_agents.py`). Changing request rate or max pages risks account action — do not modify `LINKEDIN_MAX_START`, `REQUEST_TIMEOUT`, or `RETRY_DELAY_SECONDS` without testing.
- **`LLM_DAILY_REQUEST_BUDGET = 0` means unlimited.** Set to a positive integer to enforce a hard daily cap.
- **`PRE_FILTER_ENABLED = True`** fetches `PRE_FILTER_FETCH_MULTIPLIER × JOBS_TO_SCORE_PER_RUN` jobs, filters with a cheap model, then scores the survivors — reduces expensive scoring calls significantly.
- **Supabase `service_role` key is used** (not `anon`) — it bypasses RLS. Never expose it client-side.
- **GitHub Actions workflows have no cron triggers** — if Claude Code routines are not running, the pipeline silently stops. Check ADMIN's `agents.json` if jobs stop appearing.
