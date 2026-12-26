# Workflow Dispatch Guards

Ensures all 5 GitHub Actions workflows remain manually triggered (`workflow_dispatch`) with no accidental YAML cron schedules.

## Sub-features
- Active-line check (ignoring YAML comments) for `workflow_dispatch:`.
- Rejection of active `schedule:` or `cron:` triggers across all workflow files.

## How to get to it (user POV)
Trigger workflows manually via GitHub Actions or `gh workflow run` rather than YAML crons.

## Driving it with scripts/verify-job-scraper.mjs
Preconditions: `.github/workflows/*.yml` present in the checkout.

Run `node scripts/verify-job-scraper.mjs run-cli --root .` and confirm every workflow entry in `cli-proof.json` reports `"ok": true`.

## Gotchas
- `hourly_resume_customization.yml` pins Python 3.10 while the other four workflows use Python 3.11.
