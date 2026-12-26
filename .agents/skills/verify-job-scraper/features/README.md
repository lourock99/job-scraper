# job-scraper Feature Map

Maintained verification map for offline checks covering the `job-scraper` Python pipeline and GitHub Actions workflows.

- [Python Pipeline Syntax](./python-pipeline-syntax.md): Bytecode compilation across all 11 Python modules with zero network calls.
- [Workflow Dispatch Guards](./workflow-dispatch-guards.md): All 5 GitHub Actions workflows restricted to manual `workflow_dispatch`.
- [Config and Schema Invariants](./config-and-schema-invariants.md): `config.py` choke points, `models.py` AST check, and `supabase_setup/init.sql` tables.
- [Secrets and Spend Safety](./secrets-and-spend-safety.md): Tracked-file hygiene blocking `.env` and personal resume artifacts.
