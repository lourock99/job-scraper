---
name: verify-job-scraper
description: "Verify job-scraper offline Python syntax, GitHub Actions workflow_dispatch-only guards, config/schema invariants, and tracked-file secret hygiene without touching Supabase, LinkedIn, or LLMs. Use before shipping pipeline or workflow changes."
disable-model-invocation: true
---

# Verify job-scraper

Runs deterministic offline checks across all 11 Python modules, 5 GitHub Actions workflows, `config.py` invariants, `models.py` AST schemas, and `supabase_setup/init.sql` without ever triggering live scrapes, Supabase writes, or paid LLM requests.

## Launch

No server runs in this repository. Verify required modules, workflows, and git tracking first:

```bash
node scripts/verify-job-scraper.mjs doctor --root .
```

## Doctor

Read-only check confirming all 11 Python modules, `supabase_setup/init.sql`, all 5 `.github/workflows/*.yml` files, and zero forbidden tracked files (`.env`, `resume.json`, `resume.pdf`, `test_resume.pdf`):

```bash
node scripts/verify-job-scraper.mjs doctor --root .
```

## Drive

Run the full offline verification audit:

```bash
node scripts/verify-job-scraper.mjs run-cli \
  --root . \
  --evidence-dir /tmp/verify-evidence/job-scraper
```

The driver executes `python3 -m py_compile` on all 11 modules, asserts every workflow uses `workflow_dispatch` with zero active `schedule:`/`cron:` triggers, verifies `config.py` invariants (`SUPABASE_RESUME_STORAGE_BUCKET = "resumes"`, `PRE_FILTER_ENABLED = True`, rate limit constants), AST-parses `models.py` (without importing pydantic), and checks `init.sql` core tables.

## Evidence

Proof artifacts live under `/tmp/verify-evidence/job-scraper/`:
- `cli-proof.json` recording `pyCompileExit`, per-workflow audit results, `configAudit`, `initSqlAudit`, and `modelsAudit`.

## Cleanup

No temporary processes are launched (`__pycache__` is gitignored). Confirm clean git status and preserved evidence:

```bash
git status --short
ls -la /tmp/verify-evidence/job-scraper
```

Never delete `/tmp/verify-evidence/job-scraper/`.

## Helpers

- `scripts/verify-job-scraper.mjs` (executable): `doctor`, `run-cli`.
- `scripts/test-verify-job-scraper.mjs`: unit tests (`node --test scripts/test-verify-job-scraper.mjs`).

## Feature Map

See [features/README.md](./features/README.md) for the maintained user-facing feature journeys.
