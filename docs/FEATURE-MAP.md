# Feature map

This reference lists verified Python entry points, GitHub Actions workflows, scrapers, and supporting modules in `job-scraper` at base commit `ac0655d`.

## Python CLI entry points

Run scripts from the repository root with environment variables loaded from `.env` or GitHub Actions secrets.

| Script | Role | Key symbols |
|---|---|---|
| `scraper.py` | Scrapes enabled job boards from `config.SCRAPING_SOURCES` and upserts rows into `jobs` | `process_linkedin_query`, `process_jsearch_query`, `process_careers_future_query`, `process_usajobs_query`, `convert_html_to_markdown` |
| `score_jobs.py` | Pre-filters unscored jobs, scores against `base_resume`, and rescores custom resumes | `format_resume_to_text`, `is_job_relevant`, `get_resume_score_from_ai`, `extract_text_from_pdf_url`, `rescore_jobs_with_custom_resume`, `main` |
| `custom_resume_generator.py` | Generates tailored resume sections, renders PDFs, uploads them, and links jobs | `extract_json_from_text`, `pdf_generator.create_resume_pdf` |
| `resume_parser.py` | Downloads `resumes/resume.pdf`, extracts text, parses via LLM, and saves `base_resume` | `extract_text_from_pdf`, `parse_resume_with_ai`, `main` |
| `job_manager.py` | Marks stale jobs expired, checks LinkedIn activity, and soft-deletes old inactive rows | `mark_expired_jobs`, `check_linkedin_job_activity`, `delete_old_inactive_jobs` |

## GitHub Actions workflows

All 5 workflows under `.github/workflows/` use `workflow_dispatch` only. No workflow defines a YAML `schedule:` cron trigger. External schedulers invoke them via `gh workflow run`.

| Workflow | Name | Trigger | Python version | Script |
|---|---|---|---|---|
| `.github/workflows/scrape_jobs.yml` | Daily Job Scraper | `workflow_dispatch` | `3.11` | `python scraper.py` |
| `.github/workflows/score_jobs.yml` | Job Scorer | `workflow_dispatch` | `3.11` | `python score_jobs.py` |
| `.github/workflows/hourly_resume_customization.yml` | Resume Customization | `workflow_dispatch` | `3.10` | `python custom_resume_generator.py` |
| `.github/workflows/job_manager.yml` | Daily Job Manager | `workflow_dispatch` | `3.11` | `python job_manager.py` |
| `.github/workflows/parse_resume.yml` | Parse Resume Manually | `workflow_dispatch` | `3.11` | `python resume_parser.py` |

## Job boards in `scraper.py`

`scraper.py` implements 4 job board processors. `config.SCRAPING_SOURCES` currently enables `["linkedin", "jsearch", "usajobs"]`.

| Source key | Processor function | Enabled by default | `MAX_JOBS_PER_SEARCH` default |
|---|---|---|---|
| `linkedin` | `process_linkedin_query` (uses `_fetch_linkedin_job_ids`, `_fetch_linkedin_job_details`) | Yes | `2` |
| `jsearch` | `process_jsearch_query` | Yes | `10` |
| `usajobs` | `process_usajobs_query` | Yes | `10` |
| `careers_future` | `process_careers_future_query` (uses `_fetch_careers_future_jobs`, `_fetch_careers_future_job_details`, `_get_careers_future_job_company_name`) | No | `10` |

## Core modules

| File | Responsibility | Key symbols |
|---|---|---|
| `config.py` | Central configuration for Supabase names, LLM models, queries, rate limits, and lifecycle windows | `SCRAPING_SOURCES`, `LLM_MODEL`, `PRE_FILTER_MODEL`, `PRE_FILTER_ENABLED`, `LLM_DAILY_REQUEST_BUDGET`, `LINKEDIN_F_WT`, `MAX_JOBS_PER_SEARCH` |
| `llm_client.py` | LiteLLM wrapper with rate limiting, retries, and budget tracking | `RateLimiter`, `LLMClient`, `_create_client`, `primary_client` |
| `models.py` | Pydantic validation schemas for resume parsing and structured LLM outputs | `Resume`, `Education`, `Experience`, `Project`, `Certification`, `Links`, `SummaryOutput`, `SkillsOutput`, `ExperienceListOutput`, `SingleExperienceOutput`, `ProjectListOutput`, `SingleProjectOutput`, `ValidationResponse` |
| `pdf_generator.py` | ReportLab renderer returning ATS-friendly PDF bytes | `create_resume_pdf` |
| `supabase_utils.py` | Database and storage CRUD layer | `get_existing_jobs_from_supabase`, `save_jobs_to_supabase`, `get_jobs_to_score`, `get_top_scored_jobs_to_apply`, `get_top_scored_jobs_for_resume_generation`, `get_jobs_to_rescore`, `update_job_score`, `get_job_by_id`, `upload_customized_resume_to_storage`, `update_job_with_resume_link`, `save_customized_resume`, `get_customized_resume`, `download_resume_from_storage`, `save_base_resume`, `get_base_resume` |
| `user_agents.py` | Rotating user-agent strings for scraping | User-agent list |

## Supabase schema and storage boundary

`supabase_setup/init.sql` is the schema source of truth shared with the companion `jobs-scraper-web` dashboard.

- Tables are `public.jobs`, `public.customized_resumes`, and `public.base_resume`.
- RPC functions are `get_applied_jobs_sorted`, `get_jobs_for_rescore`, `get_jobs_for_resume_generation_custom_sort`, and `get_top_scored_jobs_custom_sort`.
- Private storage buckets (`public = false`) are `resumes` (base PDF named `resume.pdf`) and `personalized_resumes` (tailored PDFs).
