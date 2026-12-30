// Token hook (founder, 29 Dec 2026, later directive). Hand over after 150,000 tokens of work above the starting size; no session passes 350,000 in total.
// So: a warning from the starting size + 150,000; from 330,000 only saving and handover work, which keeps 20,000 for the handover itself.
// Starting size = the first measured call of the session (tools, rules and brief are already in it).
// Measured = the session transcript: main-chain lines with message.usage, input + cache read + cache write + output.
// get_session reported 0 all session long (P367, P368), so it is not used. No such line = "not measured", never 0.
// The highest number counts, so a compaction does not reopen a session that had reached the ceiling.
// Sub-agents are held to the number of the session that started them. This is a guard against drift, not a security boundary.
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const CLOSE = 330_000;
const WORK = 150_000, CEILING = 350_000, STEP = 10_000;
const PARTS = ['input_tokens', 'cache_read_input_tokens', 'cache_creation_input_tokens', 'output_tokens'];
const say = n => n.toLocaleString('en-US');

export function measure(file) {
  if (!file || !existsSync(file)) return null;
  let start = null, top = null;
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (!line.includes('"usage"')) continue;
    let d; try { d = JSON.parse(line); } catch { continue; }
    const u = d?.message?.usage;
    if (!u || d.isSidechain === true) continue;
    const n = PARTS.reduce((s, k) => s + (Number(u[k]) || 0), 0);
    if (n <= 0) continue;
    start ??= n;
    if (top === null || n > top) top = n;
  }
  return top === null ? null : { start, used: top };
}

const GIT = /^git( -C \S+)? (add|commit|push|status|log|diff|show|fetch|rev-parse|switch)( |$)/;
const GIT_NO = / (--force\S*|--no-verify|--delete|--mirror|--prune|--output\S*|--ext-diff|--exec\S*|--(receive|upload)-pack\S*|-[a-zA-Z]*[fdn][a-zA-Z]*|[:+]\S*)(?= |$)/;
const GH = /^gh api .*\brepos\/[^/ ]+\/[^/ ]+\/(pulls(\/\d+)?|issues\/\d+\/comments)( |$)/;
const GH_NO = / (-X|--method)[ =]?(DELETE|PUT)\b/i;

export function handoverCommand(command) {
  let unsafe = false;
  // A quoted text keeps its words but loses its shell characters, so a flag in quotes is still seen as a flag.
  const flat = String(command).replace(/'([^']*)'|"((?:\\[\s\S]|[^"\\])*)"/g, (_, single, double) => {
    if (double !== undefined && /`|\$\(/.test(double.replace(/\\[\s\S]/g, ''))) unsafe = true;
    return (single ?? double).replace(/[\s;&|<>`$()\\'"]+/g, '_');
  });
  if (unsafe || /[`$\\<>()'"]/.test(flat)) return false;
  const parts = flat.split(/&&|;|\n/).map(p => p.trim().replace(/[ \t]+/g, ' ')).filter(Boolean);
  return parts.length > 0 && parts.every(p => !/[|&]/.test(p) && (/^cd \S+$/.test(p)
    || (GIT.test(p) && !(/ push( |$)/.test(p) || / commit( |$)/.test(p) ? GIT_NO.test(p) : / (--output\S*|--ext-diff|--exec\S*|--upload-pack\S*)/.test(p)))
    || (GH.test(p) && !GH_NO.test(p))));
}

const TOOLS = /^(mcp__claude-code-remote__(create_session|send_message|set_session_title|set_session_tags|get_session)|SendMessage|ReadNotifications|WrapUp|TaskStop)$/;
export function allowedAtCeiling(tool, input = {}, root = process.cwd()) {
  if (TOOLS.test(tool)) return true;
  if (tool === 'Bash') return handoverCommand(input.command ?? '');
  if (!['Read', 'Edit', 'Write'].includes(tool)) return false;
  const p = relative(root, resolve(root, String(input.file_path ?? '')));
  return p === 'docs/product/SESSION_STATE.md' || p.startsWith('docs/session-handover/')
    || /^testing\/v6\/p\d+\/[^/]+\.md$/.test(p); // a reviewer writes the verdict and the handover beside the evidence
}

function main() {
  let i; try { i = JSON.parse(readFileSync(0, 'utf8')); } catch { i = {}; }
  const event = i.hook_event_name, m = measure(i.transcript_path);
  const used = m?.used ?? null, warn = m ? Math.min(m.start + WORK, CLOSE) : null;
  if (event === 'PreToolUse') {
    if (used === null || used < CLOSE || allowedAtCeiling(i.tool_name, i.tool_input, process.env.CLAUDE_PROJECT_DIR || process.cwd())) return;
    process.stderr.write(`STOP: ${say(used)} measured tokens. No session passes ${say(CEILING)}, so from ${say(CLOSE)} it may only commit, push and handover (founder, 29 Dec 2026). `
      + 'Allowed: git add, commit -m, push, fetch, status, log, diff; the pull request text with gh api; docs/product/SESSION_STATE.md and docs/session-handover/, and .md files in testing/v6/pNNN/; messages, session names and tags; create_session for the successor. Hand over now.\n');
    process.exitCode = 2;
    return;
  }
  // Said once per step, so the warning itself does not fill the session.
  const level = used === null ? 'none' : used < warn ? null : String(Math.floor((used - warn) / STEP));
  if (level === null) return;
  const note = join(process.env.TMPDIR || tmpdir(), `token-guard-${String(i.session_id || 'default').replace(/[^\w-]/g, '')}`);
  if (existsSync(note) && readFileSync(note, 'utf8') === level) return;
  try { writeFileSync(note, level); } catch { /* the warning is then repeated, never lost */ }
  const text = used === null
    ? 'Tokens: not measured (the transcript has no usage line yet or cannot be read). Do not report a number.'
    : `Tokens: ${say(used)} measured, ${say(m.start)} of it the starting size. The line is ${say(warn)}: finish only the fix or test under way, then hand over. From ${say(CLOSE)} only commit, push and handover work; no session passes ${say(CEILING)}. `
      + 'A worker reports to the orchestrator, which opens the successor with create_session; never give the founder a prompt to paste.';
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: event, additionalContext: text } }));
}
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) main();
