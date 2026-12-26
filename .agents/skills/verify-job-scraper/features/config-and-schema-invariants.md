# Config and Schema Invariants

Pins central configuration constants, structured-output Pydantic model limits, and Supabase bootstrap table names.

## Sub-features
- `config.py` invariants: `SUPABASE_RESUME_STORAGE_BUCKET = "resumes"`, `PRE_FILTER_ENABLED = True`, `LINKEDIN_MAX_START`, `REQUEST_TIMEOUT`, `RETRY_DELAY_SECONDS`.
- `models.py` AST audit ensuring every `BaseModel` subclass parses cleanly and has <= 24 optional fields.
- `supabase_setup/init.sql` definitions for `jobs`, `base_resume`, and `customized_resumes`.

## How to get to it (user POV)
Review `config.py`, `models.py`, and `supabase_setup/init.sql` whenever changing pipeline fields or storage paths.

## Driving it with scripts/verify-job-scraper.mjs
Preconditions: Python 3 stdlib (no `pydantic` install needed for AST parsing).

Run `node scripts/verify-job-scraper.mjs run-cli --root .` and verify `configAudit.ok`, `initSqlAudit.ok`, and `modelsAudit.ok` are all `true`.

## Gotchas
- `LLM_DAILY_REQUEST_BUDGET = 0` means unlimited; always set a positive cap if running targeted live LLM tests.
