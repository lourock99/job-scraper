# job-scraper

Headless Python scraping, LiteLLM scoring, and resume-tailoring pipeline backed by Supabase (schema source of truth: `supabase_setup/init.sql`).

- Principles, architecture, and feature map: `docs/PRODUCT.md`, `docs/SECURITY.md`, `docs/ARCHITECTURE.md`, `docs/FEATURE-MAP.md`.

## Non-Obvious Invariants
- **No test suite & workflow triggers:** Verify via targeted script runs and Actions logs. All 5 GitHub Actions workflows use `workflow_dispatch` only (no YAML cron; triggered externally via `gh workflow run`). `hourly_resume_customization.yml` pins Python 3.10; the other four use 3.11.
- **Central choke points:** Keep search queries, models, rate limits, and table names in `config.py`. Route LLM calls through `llm_client.primary_client.generate_content()` (provider-prefixed LiteLLM names) and DB/storage calls through `supabase_utils.py`.
- **Storage contract:** Base resume in bucket `resumes` must be named `resume.pdf`.
- **Rate limits & spend:** Do not alter `LINKEDIN_MAX_START`, `REQUEST_TIMEOUT`, or `RETRY_DELAY_SECONDS` without testing (Playwright account-action risk). `LLM_DAILY_REQUEST_BUDGET = 0` means unlimited; set a positive cap when testing. Keep `PRE_FILTER_ENABLED = True` to filter cheaply before full scoring.
- **Public fork secrets:** Load `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `LLM_API_KEY`, `JSEARCH_API_KEY`, `USAJOBS_API_KEY`, and `USAJOBS_API_EMAIL` from `.env` or GitHub Secrets only; never commit secrets or personal data.
