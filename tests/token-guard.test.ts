// The token hook (founder rule 2, 29 Dec 2026): warn at 150,000 measured tokens; from 200,000 only commit, push and handover.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

type Line = Record<string, unknown>;
const used = (total: number, extra: Line = {}): Line => ({ type: 'assistant', isSidechain: false,
  message: { usage: { input_tokens: 2, cache_read_input_tokens: total - 1002, cache_creation_input_tokens: 900, output_tokens: 100 } }, ...extra });

function run(lines: Line[] | null, input: Line, dir = mkdtempSync(join(tmpdir(), 'tok-'))) {
  const transcript = join(dir, 't.jsonl');
  if (lines) writeFileSync(transcript, lines.map(l => JSON.stringify(l)).join('\n') + '\n');
  const r = spawnSync('node', ['.claude/hooks/token-guard.mjs'], { encoding: 'utf8', env: { ...process.env, TMPDIR: dir, CLAUDE_PROJECT_DIR: '/repo' },
    input: JSON.stringify({ session_id: 's1', transcript_path: transcript, ...input }) });
  return { code: r.status, out: r.stdout, err: r.stderr, dir };
}
const pre = (tool_name: string, tool_input: Line = {}) => ({ hook_event_name: 'PreToolUse', tool_name, tool_input });
const post = { hook_event_name: 'PostToolUse', tool_name: 'Bash', tool_input: {} };
const bash = (command: string) => pre('Bash', { command });

describe('token guard', () => {
  it('TG-01 is silent below 150,000 and blocks nothing', () => {
    expect(run([used(149_999)], post)).toMatchObject({ code: 0, out: '' });
    expect(run([used(199_999)], bash('npm test')).code).toBe(0);
  });
  it('TG-02 warns from 150,000 with the measured number, and not again until 10,000 more', () => {
    const a = run([used(150_000)], post);
    const j = JSON.parse(a.out).hookSpecificOutput;
    expect(j.hookEventName).toBe('PostToolUse'); expect(j.additionalContext).toMatch(/150,000[\s\S]*hand over/i);
    expect(run([used(155_000)], post, a.dir).out).toBe('');
    expect(run([used(160_000)], post, a.dir).out).toContain('160,000');
  });
  it('TG-03 from 200,000 refuses other work and says what is allowed', () => {
    for (const p of [bash('npm test'), pre('Edit', { file_path: '/repo/src/App.tsx' }), pre('Agent'), pre('Read', { file_path: '/repo/PRD.md' }), pre('mcp__x__anything')]) {
      const r = run([used(200_000)], p);
      expect(r.code, p.tool_name).toBe(2); expect(r.err).toMatch(/200,000[\s\S]*commit, push and handover/);
    }
  });
  it('TG-04 from 200,000 still lets a session commit, push and hand over', () => {
    for (const p of [bash('git add -A && git commit -m "Hand over; next: $5 (a | b)\n\nmore > text"'), bash('git push -u origin job3/x'), bash('git status -sb; git log -1'),
      bash("gh api -X PATCH repos/o/r/pulls/7 -f body='Goal; next `step`'"), pre('Edit', { file_path: '/repo/docs/product/SESSION_STATE.md' }), pre('Write', { file_path: '/repo/docs/session-handover/X.md' }),
      pre('mcp__claude-code-remote__send_message'), pre('mcp__claude-code-remote__set_session_title'), pre('SendMessage')])
      expect(run([used(250_000)], p), JSON.stringify(p)).toMatchObject({ code: 0 });
  });
  it('TG-05 from 200,000 a refused command cannot hide behind git', () => {
    for (const c of ['git status && npm test', 'git status | sh', 'git commit -m "$(npm test)"', 'git commit -m "`npm test`"', 'git status\nnpm test', 'git status & npm test', 'git log > src/a.ts',
      'git -c alias.x=!sh x', 'git push --force origin x', 'git push origin --delete x', 'git push origin :x', 'git commit --no-verify -m x', 'git push --receive-pack=sh origin x',
      'gh api -X PUT repos/o/r/pulls/7/merge', 'gh api -X DELETE repos/o/r/git/refs/heads/x'])
      expect(run([used(200_000)], bash(c)).code, c).toBe(2);
    expect(run([used(200_000)], pre('Write', { file_path: '/repo/docs/session-handover/../../src/a.ts' })).code).toBe(2);
  });
  it('TG-06 counts only the main chain, never a sub-agent line', () => {
    expect(run([used(100_000), used(900_000, { isSidechain: true })], bash('npm test')).code).toBe(0);
  });
  it('TG-07 stays closed after a compaction: the highest measured number counts', () => {
    expect(run([used(205_000), used(40_000)], bash('npm test')).code).toBe(2);
  });
  it('TG-08 says "not measured", never 0, when no line can be read, once, and does not block', () => {
    for (const lines of [null, [{ type: 'user' }], [{ type: 'assistant', message: { usage: {} } }]] as (Line[] | null)[]) {
      const r = run(lines, post);
      expect(r.code).toBe(0); expect(r.out).toContain('not measured'); expect(r.out).not.toMatch(/\b0 tokens/);
      expect(run(lines, post, r.dir).out).toBe('');
      expect(run(lines, bash('npm test')).code).toBe(0);
    }
  });
  it('TG-09 settings.json runs it before and after every tool and on a prompt, and compaction comes just after the ceiling', () => {
    const s = JSON.parse(readFileSync('.claude/settings.json', 'utf8'));
    for (const e of ['PreToolUse', 'PostToolUse', 'UserPromptSubmit']) expect(JSON.stringify(s.hooks[e]), e).toContain('token-guard.mjs');
    for (const e of ['PreToolUse', 'PostToolUse']) expect(s.hooks[e].find((x: { matcher?: string }) => !x.matcher || x.matcher === '*'), e).toBeTruthy();
    const at = Number(s.env.CLAUDE_CODE_AUTO_COMPACT_WINDOW) * Number(s.env.CLAUDE_AUTOCOMPACT_PCT_OVERRIDE) / 100;
    expect(at).toBeGreaterThan(200_000); expect(at).toBeLessThanOrEqual(215_000);
  });
});
