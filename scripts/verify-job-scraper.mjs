#!/usr/bin/env node
// Executable offline verification driver for job-scraper (Python pipeline + workflows + config invariants).
// Subcommands:
//   doctor [--root .]
//   run-cli [--root .] [--evidence-dir /tmp/verify-evidence/job-scraper]
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const DEFAULT_EVIDENCE_DIR = '/tmp/verify-evidence/job-scraper';
const PYTHON_MODULES = [
  'config.py',
  'custom_resume_generator.py',
  'job_manager.py',
  'llm_client.py',
  'models.py',
  'pdf_generator.py',
  'resume_parser.py',
  'score_jobs.py',
  'scraper.py',
  'supabase_utils.py',
  'user_agents.py',
];
const WORKFLOW_FILES = [
  'hourly_resume_customization.yml',
  'job_manager.yml',
  'parse_resume.yml',
  'score_jobs.yml',
  'scrape_jobs.yml',
];
const FORBIDDEN_TRACKED_PATTERNS = [
  /(?:^|\/)\.env(?:\.|$)/,
  /(?:^|\/)resume\.json$/,
  /(?:^|\/)resume\.pdf$/,
  /(?:^|\/)test_resume\.pdf$/,
];

function parseFlags(argv) {
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg.startsWith('--')) {
      const key = arg.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        flags[key] = true;
      } else {
        flags[key] = next;
        i += 1;
      }
    }
  }
  return flags;
}

export function findForbiddenTrackedFiles(files) {
  return files.filter((f) => FORBIDDEN_TRACKED_PATTERNS.some((re) => re.test(f)));
}

export function auditWorkflowYaml(filename, text) {
  const activeLines = String(text || '')
    .split(/\r?\n/)
    .map((line) => line.replace(/#.*$/, ''));
  const hasDispatch = activeLines.some((l) => /^\s*workflow_dispatch\s*:/.test(l));
  const hasSchedule = activeLines.some((l) => /^\s*(?:schedule|cron)\s*:/.test(l));
  const errors = [];
  if (!hasDispatch) errors.push(`${filename}: missing workflow_dispatch trigger`);
  if (hasSchedule) errors.push(`${filename}: contains active schedule/cron trigger`);
  return { file: filename, hasDispatch, hasSchedule, ok: errors.length === 0, errors };
}

export function auditConfigInvariants(text) {
  const src = String(text || '');
  const checks = {
    resumeBucketIsResumes: /SUPABASE_RESUME_STORAGE_BUCKET\s*=\s*["']resumes["']/.test(src),
    preFilterEnabledTrue: /PRE_FILTER_ENABLED\s*=\s*True\b/.test(src),
    hasLinkedinMaxStart: /^LINKEDIN_MAX_START\s*=/m.test(src),
    hasRequestTimeout: /^REQUEST_TIMEOUT\s*=/m.test(src),
    hasRetryDelaySeconds: /^RETRY_DELAY_SECONDS\s*=/m.test(src),
  };
  return { ok: Object.values(checks).every(Boolean), checks };
}

export function auditInitSql(text) {
  const sql = String(text || '').toLowerCase();
  const tables = ['jobs', 'base_resume', 'customized_resumes'];
  const missing = tables.filter((t) => !new RegExp(`create\\s+table\\s+(?:if\\s+not\\s+exists\\s+)?(?:"?public"?\\.)?"?${t}"?\\b`).test(sql));
  return { ok: missing.length === 0, missing };
}

function runDoctor(rootDir) {
  const checks = [];
  const check = (name, ok, detail) => checks.push({ name, ok, detail });

  const missingPy = PYTHON_MODULES.filter((f) => !existsSync(path.join(rootDir, f)));
  check('python_modules', missingPy.length === 0, missingPy.length === 0 ? `${PYTHON_MODULES.length}/${PYTHON_MODULES.length} present` : `missing: ${missingPy.join(', ')}`);

  const initSqlPath = path.join(rootDir, 'supabase_setup', 'init.sql');
  check('init_sql', existsSync(initSqlPath), 'supabase_setup/init.sql');

  const wfDir = path.join(rootDir, '.github', 'workflows');
  const missingWf = WORKFLOW_FILES.filter((f) => !existsSync(path.join(wfDir, f)));
  check('workflows', missingWf.length === 0, missingWf.length === 0 ? `${WORKFLOW_FILES.length}/${WORKFLOW_FILES.length} present` : `missing: ${missingWf.join(', ')}`);

  const gitRes = spawnSync('git', ['-C', rootDir, 'ls-files'], { encoding: 'utf8' });
  const tracked = (gitRes.stdout || '').split('\n').filter(Boolean);
  const forbidden = findForbiddenTrackedFiles(tracked);
  check(
    'no_forbidden_tracked_files',
    gitRes.status === 0 && forbidden.length === 0,
    forbidden.length === 0 ? `${tracked.length} tracked files clean` : `forbidden: ${forbidden.join(', ')}`,
  );

  const ok = checks.every((c) => c.ok);
  console.log(JSON.stringify({ ok, rootDir, checks }, null, 2));
  process.exit(ok ? 0 : 1);
}

function runCli(rootDir, evidenceDir) {
  mkdirSync(evidenceDir, { recursive: true });
  const pyCompile = spawnSync('python3', ['-m', 'py_compile', ...PYTHON_MODULES], {
    cwd: rootDir,
    encoding: 'utf8',
  });

  const wfDir = path.join(rootDir, '.github', 'workflows');
  const workflows = (existsSync(wfDir) ? readdirSync(wfDir).filter((f) => f.endsWith('.yml')).sort() : []).map((f) =>
    auditWorkflowYaml(f, readFileSync(path.join(wfDir, f), 'utf8')),
  );

  const configAudit = auditConfigInvariants(readFileSync(path.join(rootDir, 'config.py'), 'utf8'));
  const initSqlAudit = auditInitSql(readFileSync(path.join(rootDir, 'supabase_setup', 'init.sql'), 'utf8'));

  const astScript = [
    'import ast, json, pathlib',
    'tree = ast.parse(pathlib.Path("models.py").read_text(encoding="utf-8"))',
    'models = []',
    'for node in tree.body:',
    '  if isinstance(node, ast.ClassDef) and any(isinstance(b, ast.Name) and b.id == "BaseModel" for b in node.bases):',
    '    opt = 0',
    '    total = 0',
    '    for stmt in node.body:',
    '      if isinstance(stmt, ast.AnnAssign):',
    '        total += 1',
    '        ann = ast.unparse(stmt.annotation) if hasattr(ast, "unparse") else ""',
    '        if stmt.value is not None or "Optional" in ann or "None" in ann:',
    '          opt += 1',
    '    models.append({"name": node.name, "fields": total, "optionalFields": opt})',
    'print(json.dumps({"ok": len(models) > 0 and all(m["optionalFields"] <= 24 for m in models), "models": models}))',
  ].join('\n');
  const modelsRes = spawnSync('python3', ['-c', astScript], { cwd: rootDir, encoding: 'utf8' });
  let modelsAudit = { ok: false, error: modelsRes.stderr || 'AST parse failed' };
  if (modelsRes.status === 0) {
    try {
      modelsAudit = JSON.parse(modelsRes.stdout.trim());
    } catch {
      modelsAudit = { ok: false, error: 'Failed to parse AST JSON output' };
    }
  }

  const proof = {
    ok:
      pyCompile.status === 0 &&
      workflows.length === WORKFLOW_FILES.length &&
      workflows.every((w) => w.ok) &&
      configAudit.ok &&
      initSqlAudit.ok &&
      modelsAudit.ok,
    rootDir,
    pyCompileExit: pyCompile.status ?? -1,
    pyCompileStderr: pyCompile.stderr || '',
    workflows,
    configAudit,
    initSqlAudit,
    modelsAudit,
  };
  writeFileSync(path.join(evidenceDir, 'cli-proof.json'), JSON.stringify(proof, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify(proof, null, 2));
  if (!proof.ok) process.exit(1);
}

function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const flags = parseFlags(rest);
  const rootDir = typeof flags.root === 'string' ? path.resolve(flags.root) : process.cwd();
  const evidenceDir = typeof flags['evidence-dir'] === 'string' ? flags['evidence-dir'] : DEFAULT_EVIDENCE_DIR;

  switch (cmd) {
    case 'doctor':
      runDoctor(rootDir);
      return;
    case 'run-cli':
      runCli(rootDir, evidenceDir);
      return;
    default:
      throw new Error('Usage: node scripts/verify-job-scraper.mjs <doctor | run-cli> [--root .] [--evidence-dir <dir>]');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try {
    main();
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  }
}
