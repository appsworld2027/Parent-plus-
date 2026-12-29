// Token hook (founder rule 2, 29 Dec 2026). Warns at 150,000 measured tokens; from 200,000 allows only commit, push and handover.
// Measured = the session transcript: main-chain lines with message.usage, input + cache read + cache write + output.
// get_session reported 0 all session long (P367, P368), so it is not used. No such line = "not measured", never 0.
// The highest number counts, so a compaction does not reopen a session that had reached the ceiling.
// Sub-agents are held to the number of the session that started them. This is a guard against drift, not a security boundary.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';

const WARN = 150_000, CEILING = 200_000, STEP = 10_000;
const PARTS = ['input_tokens', 'cache_read_input_tokens', 'cache_creation_input_tokens', 'output_tokens'];
const say = n => n.toLocaleString('en-US');

export function measure(file) {
  if (!file || !existsSync(file)) return null;
  let top = null;
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (!line.includes('"usage"')) continue;
    let d; try { d = JSON.parse(line); } catch { continue; }
    const u = d?.message?.usage;
    if (!u || d.isSidechain === true) continue;
    const n = PARTS.reduce((s, k) => s + (Number(u[k]) || 0), 0);
    if (n > 0 && (top === null || n > top)) top = n;
  }
  return top;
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

const TOOLS = /^(mcp__claude-code-remote__(send_message|set_session_title|set_session_tags|get_session)|SendMessage|ReadNotifications|WrapUp|TaskStop)$/;
export function allowedAtCeiling(tool, input = {}, root = process.cwd()) {
  if (TOOLS.test(tool)) return true;
  if (tool === 'Bash') return handoverCommand(input.command ?? '');
  if (!['Read', 'Edit', 'Write'].includes(tool)) return false;
  const p = relative(root, resolve(root, String(input.file_path ?? '')));
  return p === 'docs/product/SESSION_STATE.md' || p.startsWith('docs/session-handover/');
}

function main() {
  let i; try { i = JSON.parse(readFileSync(0, 'utf8')); } catch { i = {}; }
  const event = i.hook_event_name, used = measure(i.transcript_path);
  if (event === 'PreToolUse') {
    if (used === null || used < CEILING || allowedAtCeiling(i.tool_name, i.tool_input, process.env.CLAUDE_PROJECT_DIR || process.cwd())) return;
    process.stderr.write(`STOP: ${say(used)} measured tokens. From ${say(CEILING)} a session may only commit, push and handover (founder rule 2). `
      + 'Allowed: git add, commit -m, push, status, log, diff; the pull request text with gh api; docs/product/SESSION_STATE.md and docs/session-handover/; a message to the orchestrator. Hand over now.\n');
    process.exitCode = 2;
    return;
  }
  // Said once per step, so the warning itself does not fill the session.
  const level = used === null ? 'none' : used < WARN ? null : String(Math.floor(used / STEP));
  if (level === null) return;
  const note = join(process.env.TMPDIR || tmpdir(), `token-guard-${String(i.session_id || 'default').replace(/[^\w-]/g, '')}`);
  if (existsSync(note) && readFileSync(note, 'utf8') === level) return;
  try { writeFileSync(note, level); } catch { /* the warning is then repeated, never lost */ }
  const text = used === null
    ? 'Tokens: not measured (the transcript has no usage line yet or cannot be read). Do not report a number.'
    : `Tokens: ${say(used)} measured. The line is ${say(WARN)}: finish only the fix or test under way, then hand over. From ${say(CEILING)} only commit, push and handover work (founder rule 2).`;
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: event, additionalContext: text } }));
}
main();
