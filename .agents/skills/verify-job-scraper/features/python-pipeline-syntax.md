# Python Pipeline Syntax

Catches syntax regressions across the headless scraping, scoring, parsing, and PDF generation scripts without executing external requests.

## Sub-features
- `python3 -m py_compile` over all 11 root `.py` modules.
- Offline execution requiring Python 3 stdlib only.

## How to get to it (user POV)
Run `python3 -m py_compile *.py` from the repository root before pushing pipeline changes.

## Driving it with scripts/verify-job-scraper.mjs
Preconditions: Python 3 installed locally.

Run `node scripts/verify-job-scraper.mjs run-cli --root . --evidence-dir /tmp/verify-evidence/job-scraper` and verify `pyCompileExit === 0`.

## Gotchas
- Never execute `scraper.py`, `score_jobs.py`, or `custom_resume_generator.py` directly during offline verification; those hit LinkedIn, Supabase, or LiteLLM.
