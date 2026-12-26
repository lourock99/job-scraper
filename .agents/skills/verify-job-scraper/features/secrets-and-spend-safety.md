# Secrets and Spend Safety

Prevents accidental commits of `.env` credentials or personal resume files on this public fork.

## Sub-features
- `git ls-files` audit against `.env*`, `resume.json`, `resume.pdf`, and `test_resume.pdf`.
- Zero live calls to Supabase, LinkedIn, JSearch, USAJobs, or LiteLLM during verification.

## How to get to it (user POV)
Keep credentials in `.env` or GitHub Secrets only and confirm `.gitignore` excludes personal artifacts.

## Driving it with scripts/verify-job-scraper.mjs
Preconditions: Git CLI and a local `job-scraper` checkout.

Run `node scripts/verify-job-scraper.mjs doctor --root .` and verify `no_forbidden_tracked_files` passes.

## Gotchas
- `job-scraper` has an `upstream` remote (`anandanair/shortlisted.git`); always open PRs explicitly against `lourock99/job-scraper`.
