import 'server-only';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { z } from 'zod';
import type { ClaudeCliStatus, TestResult } from '@/lib/claude-types';
import { VISION_EFFORTS, type VisionEffort } from '@/lib/vision-contract';
import { runProcess } from '../proc/run';
import { SECRET_ENV_NAMES } from '../secrets';

// Claude Code CLI integration (D-10, D-18). Vision runs through the owner's
// Claude subscription by spawning `claude` headless; there is no API key and
// no SDK. Every spawn here:
//   - goes through runProcess (argv array, no shell, timeout, group kill)
//   - uses buildClaudeEnv(), which drops ANTHROPIC_API_KEY and app secrets
//   - runs from claudeWorkDir(), a private empty 0700 dir this process
//     created, never the shared world-writable os.tmpdir() (CR-01)
//   - passes buildClaudeArgs()' hardening flags: --restricted ignores user,
//     project and local settings files (so no planted or owner hooks or
//     permission modes) and refuses bypassPermissions; --safe-mode disables
//     CLAUDE.md (cwd and every parent), skills, plugins and hooks;
//     --strict-mcp-config drops MCP servers; tools are off unless a caller
//     asks for Read scoped to given directories
//   - uses the CLI's normal auth path; the minimal mode (API-key-only auth)
//     is never used

// Client-safe types and the readiness check live in @/lib/claude-types
// (Phase 5); re-exported so server imports are unchanged.
export {
  type ClaudeAuthState,
  type ClaudeCliStatus,
  isClaudeReady,
  type TestResult,
} from '@/lib/claude-types';

const STATUS_TIMEOUT_MS = 10_000;
const REASON_MAX = 160;

/**
 * Variables that would make the CLI bill an API or cloud account instead of
 * the plan, or send the OAuth credential to another endpoint (WR-06).
 */
export const API_BILLING_ENV = [
  'ANTHROPIC_API_KEY',
  'ANTHROPIC_AUTH_TOKEN',
  'ANTHROPIC_BASE_URL',
  'CLAUDE_CODE_USE_BEDROCK',
  'CLAUDE_CODE_USE_VERTEX',
] as const;

/** Names (never values) of API-billing variables set in this server's env. */
function apiBillingEnvSet(base: NodeJS.ProcessEnv = process.env): string[] {
  return API_BILLING_ENV.filter((name) => Boolean(base[name]?.trim()));
}

export function claudeBin(): string {
  return process.env.CLAUDE_BIN || 'claude';
}

/**
 * Claude Code session variables a parent session leaks into child processes
 * (for example CLAUDE_EFFORT or CLAUDE_CODE_DISABLE_ADAPTIVE_THINKING when the
 * app is started from a Claude Code terminal). They would silently change a
 * headless call. Every CLAUDE_CODE_* name is dropped as well, except the
 * subscription credential below. CLAUDE_CONFIG_DIR is kept.
 */
const SESSION_ENV = ['CLAUDECODE', 'CLAUDE_EFFORT', 'CLAUDE_PID'] as const;
const SESSION_ENV_PREFIX = 'CLAUDE_CODE_';
const KEEP_SESSION_ENV = new Set(['CLAUDE_CODE_OAUTH_TOKEN']);

/**
 * Copy of the env without API-billing variables, app secrets or inherited
 * Claude Code session variables.
 */
export function buildClaudeEnv(
  base: NodeJS.ProcessEnv = process.env,
): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...base };
  for (const name of API_BILLING_ENV) delete env[name];
  for (const name of Object.values(SECRET_ENV_NAMES)) delete env[name];
  for (const name of SESSION_ENV) delete env[name];
  for (const name of Object.keys(env)) {
    if (name.startsWith(SESSION_ENV_PREFIX) && !KEEP_SESSION_ENV.has(name)) {
      delete env[name];
    }
  }
  return env;
}

// Only these fields survive parsing; email and org fields are dropped here.
// apiProvider is parsed only to classify the login and is never returned.
const AuthStatusSchema = z.object({
  loggedIn: z.boolean(),
  authMethod: z.string().nullish(),
  apiProvider: z.string().nullish(),
  subscriptionType: z.string().nullish(),
});

function cut(s: string): string {
  const t = s.replace(/\s+/g, ' ').trim();
  return t.length > REASON_MAX ? t.slice(0, REASON_MAX) : t;
}

function firstLine(s: string): string {
  return (
    s
      .split('\n')
      .find((l) => l.trim())
      ?.trim() ?? ''
  );
}

function duration(ms: number): string {
  return ms < 1000 ? `${ms} ms` : `${Math.round(ms / 100) / 10} s`;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text.trim());
  } catch {
    return undefined;
  }
}

const g = globalThis as unknown as {
  __claudeCliStatus?: Map<string, ClaudeCliStatus>;
  __claudeWorkDir?: string;
};

/** True when dir is a real directory (not a link) we own with mode 0700. */
function isPrivateDir(dir: string): boolean {
  try {
    const st = fs.lstatSync(dir);
    if (!st.isDirectory() || st.isSymbolicLink()) return false;
    const uid = process.getuid?.();
    if (uid !== undefined && st.uid !== uid) return false;
    return process.platform === 'win32' || (st.mode & 0o077) === 0;
  } catch {
    return false;
  }
}

/**
 * Private working directory for every `claude` spawn (CR-01): created once
 * per process with mkdtemp (mode 0700, owned by us) and re-created if it was
 * removed or tampered with. Nobody else can plant CLAUDE.md, .claude/ or
 * .mcp.json in it.
 */
export function claudeWorkDir(): string {
  const existing = g.__claudeWorkDir;
  if (existing && isPrivateDir(existing)) return existing;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dai-claude-'));
  fs.chmodSync(dir, 0o700);
  g.__claudeWorkDir = dir;
  process.once('exit', () => {
    try {
      fs.rmdirSync(dir); // only removes it while empty; never follows links
    } catch {
      // not empty or already gone
    }
  });
  return dir;
}

function run(args: string[], timeoutMs: number) {
  return runProcess({
    command: claudeBin(),
    args,
    env: buildClaudeEnv(),
    cwd: claudeWorkDir(),
    timeoutMs,
  });
}

if (!g.__claudeCliStatus)
  g.__claudeCliStatus = new Map<string, ClaudeCliStatus>();
const cache = g.__claudeCliStatus;

export function clearClaudeCliStatusCache(): void {
  cache.clear();
}

/** Installed version and login state. maxAgeMs 0 (default) always re-checks. */
export async function getClaudeCliStatus(
  opts: { maxAgeMs?: number; timeoutMs?: number } = {},
): Promise<ClaudeCliStatus> {
  const bin = claudeBin();
  const maxAgeMs = opts.maxAgeMs ?? 0;
  const cached = cache.get(bin);
  if (cached && maxAgeMs > 0 && Date.now() - cached.checkedAt < maxAgeMs) {
    return cached;
  }

  const timeoutMs = opts.timeoutMs ?? STATUS_TIMEOUT_MS;
  const [ver, auth] = await Promise.all([
    run(['--version'], timeoutMs),
    run(['auth', 'status', '--json'], timeoutMs),
  ]);
  const apiBillingEnv = apiBillingEnvSet();
  const apiKeyInEnv = apiBillingEnv.length > 0;

  let status: ClaudeCliStatus;
  if (ver.spawnError) {
    status = {
      installed: false,
      version: null,
      auth: {
        state: 'unknown',
        authMethod: null,
        subscriptionType: null,
        reason: cut(`the CLI could not be started (${ver.spawnError.code})`),
      },
      apiKeyInEnv,
      apiBillingEnv,
      checkedAt: Date.now(),
    };
  } else {
    const token = ver.exitCode === 0 ? ver.stdout.trim().split(/\s+/)[0] : '';
    status = {
      installed: true,
      version: token ? cut(token) : null,
      auth: readAuth(auth, timeoutMs),
      apiKeyInEnv,
      apiBillingEnv,
      checkedAt: Date.now(),
    };
  }
  cache.set(bin, status);
  return status;
}

function readAuth(
  res: Awaited<ReturnType<typeof runProcess>>,
  timeoutMs: number,
): ClaudeCliStatus['auth'] {
  const unknown = (reason: string): ClaudeCliStatus['auth'] => ({
    state: 'unknown',
    authMethod: null,
    subscriptionType: null,
    reason: cut(reason),
  });
  if (res.timedOut) return unknown(`timed out after ${duration(timeoutMs)}`);
  if (res.spawnError)
    return unknown(`could not start (${res.spawnError.code})`);
  // The CLI may exit non-zero when logged out but still print the JSON.
  const parsed = AuthStatusSchema.safeParse(parseJson(res.stdout));
  if (!parsed.success) {
    const detail = firstLine(res.stderr);
    return unknown(detail || 'unreadable CLI output');
  }
  const { loggedIn, authMethod, apiProvider, subscriptionType } = parsed.data;
  const base = {
    authMethod: authMethod ? cut(authMethod) : null,
    subscriptionType: subscriptionType ? cut(subscriptionType) : null,
    reason: null,
  };
  if (!loggedIn) return { state: 'logged-out', ...base };
  // A Bedrock, Vertex or other cloud provider bills that cloud account, not
  // the plan, whatever the login method. No apiProvider field (older CLIs)
  // keeps the claude.ai rule below.
  if (apiProvider && apiProvider !== 'firstParty') {
    return { state: 'other', ...base };
  }
  if (authMethod === 'claude.ai') return { state: 'subscription', ...base };
  // A setup-token OAuth token (CLAUDE_CODE_OAUTH_TOKEN, which buildClaudeEnv
  // keeps on purpose) only exists for Claude subscription accounts and bills
  // the plan, but only on the first-party API, so a missing or other
  // apiProvider is not accepted (D-18, WR-06).
  if (authMethod === 'oauth_token' && apiProvider === 'firstParty') {
    return { state: 'subscription', ...base };
  }
  return { state: 'other', ...base };
}

// ---------------------------------------------------------------------------
// Test Claude (D-10): one tiny headless call through the subscription.

export const TEST_PROMPT = 'Reply with exactly the word OK and nothing else.';
const TEST_TIMEOUT_MS = 60_000;
export const MODEL_ID = /^[a-z0-9][a-z0-9.-]*$/;
export const LOGIN_HINT = /log ?in|\/login|authenticat/i;

export type ClaudeCallArgs = {
  prompt: string;
  model: string;
  /**
   * Absolute directories the Read tool may open (Phase 2 vision: the photo's
   * directory). Empty or omitted means no tools at all. --restricted confines
   * file tools to the working dir plus these --add-dir entries.
   */
  readDirs?: string[];
  /** JSON schema (string) for structured output (--json-schema). */
  jsonSchema?: string;
  effort?: VisionEffort;
  /** --max-turns; null or omitted leaves the flag out. */
  maxTurns?: number | null;
};

/**
 * argv for every headless call: JSON output, the model, and the hardening
 * flags (CR-01). Never includes the minimal (API-key-only) mode.
 */
export function buildClaudeArgs(opts: ClaudeCallArgs): string[] {
  const readDirs = opts.readDirs ?? [];
  for (const dir of readDirs) {
    if (!path.isAbsolute(dir) || dir.startsWith('-')) {
      throw new Error('readDirs entries must be absolute paths');
    }
  }
  const args = [
    '-p',
    opts.prompt,
    '--output-format',
    'json',
    '--model',
    opts.model,
    '--no-session-persistence',
    '--strict-mcp-config',
    '--restricted',
    '--safe-mode',
    '--permission-mode',
    'dontAsk',
  ];
  if (readDirs.length === 0) {
    args.push('--tools', '');
  } else {
    args.push('--tools', 'Read', '--allowedTools', 'Read');
    for (const dir of readDirs) args.push('--add-dir', dir);
  }
  if (opts.jsonSchema !== undefined) {
    args.push('--json-schema', opts.jsonSchema);
  }
  if (opts.effort !== undefined) {
    if (!(VISION_EFFORTS as readonly string[]).includes(opts.effort)) {
      throw new Error('invalid effort');
    }
    args.push('--effort', opts.effort);
  }
  if (typeof opts.maxTurns === 'number') {
    const n = opts.maxTurns;
    if (!Number.isInteger(n) || n < 1 || n > 20) {
      throw new Error('maxTurns must be an integer from 1 to 20');
    }
    args.push('--max-turns', String(n));
  }
  return args;
}

/** argv for the test call: no tools. */
export function buildTestArgs(model: string): string[] {
  return buildClaudeArgs({ prompt: TEST_PROMPT, model });
}

const ResultSchema = z.object({
  type: z.string().optional(),
  subtype: z.string().optional(),
  is_error: z.boolean(),
  result: z.string().optional(),
  modelUsage: z.record(z.string(), z.unknown()).optional(),
});

const NOT_INSTALLED: TestResult = {
  ok: false,
  kind: 'not-installed',
  message: 'Claude CLI not found. Install Claude Code, then try again.',
};
const NOT_LOGGED_IN: TestResult = {
  ok: false,
  kind: 'not-logged-in',
  message:
    "The Claude CLI isn't logged in. Run claude auth login in a terminal, then try again.",
};
const NOT_SUBSCRIPTION: TestResult = {
  ok: false,
  kind: 'not-subscription',
  message:
    'The Claude CLI is signed in for API billing, not your subscription. Run claude auth login, choose your Claude account, then try again.',
};
const TIMED_OUT: TestResult = {
  ok: false,
  kind: 'timeout',
  message: "Claude didn't answer within 60 seconds. Try again in a moment.",
};

function failed(reason: string): TestResult {
  const r = cut(reason).replace(/[.\s]+$/, '') || 'unknown error';
  return {
    ok: false,
    kind: 'failed',
    message: `Test failed: ${r}. Try again in a moment.`,
  };
}

function answeringModel(
  requested: string,
  usage: Record<string, unknown> | undefined,
): string {
  const keys = Object.keys(usage ?? {});
  return (
    keys.find((k) => k.startsWith(requested)) ??
    keys[0] ??
    requested
  ).slice(0, 80);
}

/** Runs one headless `claude -p` call and maps every outcome to copy. */
export async function testClaude(opts: {
  model: string;
  timeoutMs?: number;
}): Promise<TestResult> {
  if (!MODEL_ID.test(opts.model)) return failed('invalid model id');

  const status = await getClaudeCliStatus({ maxAgeMs: 0 });
  if (!status.installed) return NOT_INSTALLED;
  if (status.auth.state === 'logged-out') return NOT_LOGGED_IN;
  if (status.auth.state === 'other') return NOT_SUBSCRIPTION;

  const res = await run(
    buildTestArgs(opts.model),
    opts.timeoutMs ?? TEST_TIMEOUT_MS,
  );
  if (res.spawnError) {
    return res.spawnError.code === 'ENOENT'
      ? NOT_INSTALLED
      : failed(`could not start the CLI (${res.spawnError.code})`);
  }
  if (res.timedOut) return TIMED_OUT;

  const parsed = ResultSchema.safeParse(parseJson(res.stdout));
  if (!parsed.success) {
    if (res.exitCode !== 0) {
      const line = firstLine(res.stderr);
      if (LOGIN_HINT.test(line)) return NOT_LOGGED_IN;
      return failed(line || `the CLI exited with code ${res.exitCode}`);
    }
    return failed('unreadable CLI output');
  }
  const out = parsed.data;
  if (out.is_error) {
    const text =
      out.result?.trim() || out.subtype || 'the CLI reported an error';
    return LOGIN_HINT.test(text) ? NOT_LOGGED_IN : failed(text);
  }
  if (res.exitCode !== 0) {
    return failed(`the CLI exited with code ${res.exitCode}`);
  }
  if (!out.result?.trim()) return failed('empty answer');

  const model = answeringModel(opts.model, out.modelUsage);
  return {
    ok: true,
    model,
    message: `Claude works. ${model} answered through your subscription.`,
  };
}
