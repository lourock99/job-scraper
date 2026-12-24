# job-scraper

Python 3.11 automated job scraping, LLM scoring, and tailored resume pipeline backed by LiteLLM and Supabase (`jobs`, `base_resume`, `customized_resumes`; storage buckets `resumes`, `personalized_resumes`).

## Workflows & Verification

No automated test suite exists; verify via targeted local script runs and GitHub Actions logs. All five workflows use `workflow_dispatch` only (no YAML cron; triggered by an external scheduler via `gh workflow run`):

| Workflow | Script | Python |
|---|---|---|
| `scrape_jobs.yml` | `scraper.py` | 3.11 |
| `score_jobs.yml` | `score_jobs.py` | 3.11 |
| `hourly_resume_customization.yml` | `custom_resume_generator.py` | 3.10 |
| `job_manager.yml` | `job_manager.py` | 3.11 |
| `parse_resume.yml` | `resume_parser.py` | 3.11 |

## Reference Docs

- Principles: `docs/PRODUCT.md`, `docs/SECURITY.md`
- Architecture & schema: `docs/ARCHITECTURE.md`, `supabase_setup/init.sql` (schema source of truth)

## Non-Obvious Invariants

- **Single config & client choke points:** Keep all search queries, models, rate limits, and table names in `config.py`. Route all LLM calls through `llm_client.primary_client.generate_content()` (provider-prefixed LiteLLM names, e.g. `anthropic/claude-sonnet-4-5`) and all DB calls through `supabase_utils.py`.
- **Storage contract:** Base resume in bucket `resumes` must be named `resume.pdf`.
- **Rate-limit & spend safety:** Do not modify `LINKEDIN_MAX_START`, `REQUEST_TIMEOUT`, or `RETRY_DELAY_SECONDS` without testing (Playwright scraping risks account action). `LLM_DAILY_REQUEST_BUDGET = 0` is unlimited; set a positive cap when testing. `PRE_FILTER_ENABLED = True` cheaply filters before full scoring.
- **Secrets:** Require `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `LLM_API_KEY`, `JSEARCH_API_KEY`, `USAJOBS_API_KEY`, `USAJOBS_API_EMAIL` via `.env` or GitHub Secrets only. Never commit secrets or personal data to this public repository.
