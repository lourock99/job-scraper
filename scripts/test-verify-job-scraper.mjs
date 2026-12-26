import assert from 'node:assert/strict';
import test from 'node:test';
import {
  auditConfigInvariants,
  auditInitSql,
  auditWorkflowYaml,
  findForbiddenTrackedFiles,
} from './verify-job-scraper.mjs';

test('findForbiddenTrackedFiles catches env and personal resume files', () => {
  const flagged = findForbiddenTrackedFiles(['config.py', '.env', 'resume.json', 'resume.pdf', 'test_resume.pdf', 'README.md']);
  assert.deepEqual(flagged, ['.env', 'resume.json', 'resume.pdf', 'test_resume.pdf']);
});

test('auditWorkflowYaml requires workflow_dispatch and rejects active schedules', () => {
  assert.equal(auditWorkflowYaml('a.yml', 'on:\n  workflow_dispatch:\n  # schedule: ignored\n').ok, true);
  assert.equal(auditWorkflowYaml('b.yml', 'on:\n  schedule:\n    - cron: "0 * * * *"\n').ok, false);
});

test('auditConfigInvariants verifies bucket, pre-filter, and rate limit keys', () => {
  const sample = [
    'SUPABASE_RESUME_STORAGE_BUCKET="resumes"',
    'PRE_FILTER_ENABLED = True',
    'LINKEDIN_MAX_START = 1',
    'REQUEST_TIMEOUT = 30',
    'RETRY_DELAY_SECONDS = 15',
  ].join('\n');
  assert.equal(auditConfigInvariants(sample).ok, true);
  assert.equal(auditConfigInvariants('PRE_FILTER_ENABLED = False').ok, false);
});

test('auditInitSql requires core Supabase tables', () => {
  const sql = 'CREATE TABLE public.jobs (id int); CREATE TABLE base_resume (id int); CREATE TABLE IF NOT EXISTS customized_resumes (id int);';
  assert.equal(auditInitSql(sql).ok, true);
  assert.equal(auditInitSql('CREATE TABLE jobs (id int);').ok, false);
});
