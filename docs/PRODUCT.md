# Product Principles: job-scraper

## Purpose

A headless Python automation pipeline that discovers job listings, filters and scores them with LLMs via LiteLLM, persists results to Supabase (`jobs`, `base_resume`, `customized_resumes`), and generates tailored PDF resumes in object storage (`resumes`, `personalized_resumes`).

It serves as the backend and schema source of truth paired with the `jobs-scraper-web` dashboard.

## Core Workflows (`workflow_dispatch`)

- **Resume parsing (`resume_parser.py`):** Extracts structured data from `resumes/resume.pdf`.
- **Discovery (`scraper.py`):** Pulls listings from configured sources (Playwright/LinkedIn, JSearch, USAJobs) using parameters in `config.py`.
- **Pre-filter & scoring (`score_jobs.py`):** Applies a low-cost pre-filter (`PRE_FILTER_ENABLED = True`) before running full LLM evaluations to control API cost.
- **Resume tailoring (`custom_resume_generator.py`):** Produces customized resumes and PDFs for qualified roles.
- **Lifecycle management (`job_manager.py`):** Maintains freshness and state across stored jobs.

## Product Outcomes

- Predictable configuration centralized in `config.py`.
- Provider-agnostic LLM routing via `llm_client.py` and consistent storage/DB access via `supabase_utils.py`.
- Repeatable manual or externally scheduled `workflow_dispatch` runs with clear GitHub Actions logs.

## Explicit Non-Goals

- Not a user-facing web UI (presentation lives in `jobs-scraper-web`).
- Not an auto-apply bot; outputs support human review and application decisions.
- No YAML `schedule:` cron triggers inside GitHub Actions workflows (external schedulers trigger `workflow_dispatch`).
