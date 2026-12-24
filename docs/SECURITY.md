# Security Principles: job-scraper

## Public Fork Hygiene

- This repository is a **public fork**. Never commit `.env` files, API keys, service-role keys, personal resumes, scraped personal data, or references to private repositories, local filesystem paths, or internal management systems.

## Credentials & Secrets

- Supply `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `LLM_API_KEY` (or provider-specific keys), `JSEARCH_API_KEY`, `USAJOBS_API_KEY`, and `USAJOBS_API_EMAIL` exclusively through untracked local `.env` files or GitHub Actions Secrets.
- `SUPABASE_SERVICE_ROLE_KEY` bypasses Row Level Security (RLS). Never embed it in client-side code, logs, or committed fixtures.
- Log only non-secret status metadata in workflow output; never dump environment variables or headers.

## Untrusted Input & Prompt-Injection Defense

- Treat every scraped job description, title, company field, and external resume file as untrusted input that may contain prompt-injection attempts.
- Validate structured LLM outputs strictly against Pydantic models (`models.py`) before writing to Supabase or rendering PDFs.
- Never pass scraped text to shell commands, `eval`, or privileged tool calls.

## Rate-Limit, Platform & Spend Safety

- Preserve Playwright scraping guardrails in `config.py` (`LINKEDIN_MAX_START`, `REQUEST_TIMEOUT`, `RETRY_DELAY_SECONDS`) and user-agent rotation (`user_agents.py`) to avoid excessive request rates or account enforcement.
- Note that `LLM_DAILY_REQUEST_BUDGET = 0` means unlimited; configure a positive integer cap during testing or unattended runs to prevent runaway API spend.
- Keep `supabase_setup/init.sql` reviewed in version control so schema changes remain explicit and reproducible.
