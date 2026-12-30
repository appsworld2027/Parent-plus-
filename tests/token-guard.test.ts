// The token hook (founder, 29 Dec 2026, later directive): hand over at the starting size + 150,000; never pass 350,000 in total, so from 330,000 only saving and handover work.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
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
  const from = (start: number, now: number) => [used(start), used(now)];
  it('TG-01 is silent below the starting size + 150,000 and blocks nothing', () => {
    expect(run(from(140_000, 289_999), post)).toMatchObject({ code: 0, out: '' });
    expect(run(from(45_000, 194_999), post)).toMatchObject({ code: 0, out: '' });
    expect(run(from(140_000, 329_999), bash('npm test')).code).toBe(0);
  });
  it('TG-02 warns from the starting size + 150,000 with the measured numbers, and not again until 10,000 more', () => {
    const a = run(from(140_000, 290_000), post);
    const j = JSON.parse(a.out).hookSpecificOutput;
    expect(j.hookEventName).toBe('PostToolUse'); expect(j.additionalContext).toMatch(/290,000[\s\S]*140,000[\s\S]*hand over/i);
    expect(run(from(140_000, 295_000), post, a.dir).out).toBe('');
    expect(run(from(140_000, 300_000), post, a.dir).out).toContain('300,000');
    expect(run(from(45_000, 195_000), post).out).toContain('195,000');
    expect(run(from(200_000, 330_000), post).out, 'a very large start is still warned before the ceiling').toContain('330,000');
  });
  it('TG-03 from 330,000 refuses other work, whatever the start was, and says what is allowed', () => {
    for (const start of [45_000, 140_000]) for (const p of [bash('npm test'), pre('Edit', { file_path: '/repo/src/App.tsx' }), pre('Agent'), pre('Read', { file_path: '/repo/PRD.md' }), pre('mcp__x__anything')]) {
      const r = run(from(start, 330_000), p);
      expect(r.code, p.tool_name).toBe(2); expect(r.err).toMatch(/330,000[\s\S]*350,000[\s\S]*commit, push and handover/);
    }
  });
  it('TG-04 near, at and above the ceiling still lets a session commit, push and hand over', () => {
    for (const p of [bash('git add -A && git commit -m "Hand over; next: $5 (a | b)\n\nmore > text"'), bash('git push -u origin job3/x'), bash('git status -sb; git log -1'), bash('git fetch origin pilot/development'),
      bash("gh api -X PATCH repos/o/r/pulls/7 -f body='Goal; next `step`'"), pre('Edit', { file_path: '/repo/docs/product/SESSION_STATE.md' }), pre('Write', { file_path: '/repo/docs/session-handover/X.md' }),
      ...['create_session', 'send_message', 'get_session', 'set_session_title', 'set_session_tags'].map(t => pre(`mcp__claude-code-remote__${t}`)), pre('ReadNotifications'), pre('SendMessage')])
      for (const now of [330_000, 350_000, 400_000]) expect(run(from(140_000, now), p), `${now} ${JSON.stringify(p)}`).toMatchObject({ code: 0 });
  });
  it('TG-05 from 330,000 a refused command cannot hide behind git', () => {
    for (const c of ['git status && npm test', 'git status | sh', 'git commit -m "$(npm test)"', 'git commit -m "`npm test`"', 'git status\nnpm test', 'git status & npm test', 'git log > src/a.ts',
      'git -c alias.x=!sh x', 'git push --force origin x', 'git push origin --delete x', 'git push origin :x', 'git commit --no-verify -m x', 'git push --receive-pack=sh origin x',
      'gh api -X PUT repos/o/r/pulls/7/merge', 'gh api -X DELETE repos/o/r/git/refs/heads/x'])
      expect(run([used(330_000)], bash(c)).code, c).toBe(2);
    expect(run([used(330_000)], pre('Write', { file_path: '/repo/docs/session-handover/../../src/a.ts' })).code).toBe(2);
  });
  it('TG-06 counts only the main chain, never a sub-agent line', () => {
    expect(run([used(100_000), used(900_000, { isSidechain: true })], bash('npm test')).code).toBe(0);
  });
  it('TG-07 stays closed after a compaction: the highest measured number counts', () => {
    expect(run([used(335_000), used(40_000)], bash('npm test')).code).toBe(2);
  });
  it('TG-08 says "not measured", never 0, when no line can be read, once, and does not block', () => {
    for (const lines of [null, [{ type: 'user' }], [{ type: 'assistant', message: { usage: {} } }]] as (Line[] | null)[]) {
      const r = run(lines, post);
      expect(r.code).toBe(0); expect(r.out).toContain('not measured'); expect(r.out).not.toMatch(/\b0 tokens/);
      expect(run(lines, post, r.dir).out).toBe('');
      expect(run(lines, bash('npm test')).code).toBe(0);
    }
  });
  it('TG-09 settings.json runs it before and after every tool and on a prompt, and compaction comes only after the ceiling, so never before a handover', () => {
    const s = JSON.parse(readFileSync('.claude/settings.json', 'utf8'));
    for (const e of ['PreToolUse', 'PostToolUse', 'UserPromptSubmit']) expect(JSON.stringify(s.hooks[e]), e).toContain('token-guard.mjs');
    for (const e of ['PreToolUse', 'PostToolUse']) expect(s.hooks[e].find((x: { matcher?: string }) => !x.matcher || x.matcher === '*'), e).toBeTruthy();
    // Claude Code keeps 20,000 of the window for itself and takes the percentage of the rest: a session with a window of 1,000,000 showed 980,000 and compacts at 784,000 (29 Dec 2026).
    const at = (Number(s.env.CLAUDE_CODE_AUTO_COMPACT_WINDOW) - 20_000) * Number(s.env.CLAUDE_AUTOCOMPACT_PCT_OVERRIDE) / 100;
    expect(at).toBeGreaterThanOrEqual(365_000); // 15,000 above the ceiling, so that one large answer does not reach it
    expect(at).toBeLessThanOrEqual(375_000);
  });
  it('TG-10 from 330,000 a reviewer may still write the verdict and handover beside its evidence, and nothing else there', () => {
    const at = (file: string) => run([used(330_000)], pre('Write', { file_path: `/repo/${file}` })).code;
    for (const f of ['testing/v6/p414/REVIEW-954.md', 'testing/v6/p418/HANDOVER.md']) expect(at(f), f).toBe(0);
    for (const f of ['testing/v6/p414/probe.mjs', 'testing/v6/p414/x.spec.ts', 'testing/v6/p414/deep/a.md', 'testing/v6/a.md', 'testing/v6/p414/../../../src/a.md', 'testing/v6/p414x/a.md']) expect(at(f), f).toBe(2);
  });
  it('TG-11 reached through a linked folder it still refuses', () => {
    const dir = mkdtempSync(join(tmpdir(), 'tok-')), link = join(dir, 'link'), t = join(dir, 't.jsonl'); symlinkSync(resolve('.'), link); writeFileSync(t, JSON.stringify(used(330_000)));
    const r = spawnSync('node', [join(link, '.claude/hooks/token-guard.mjs')], { encoding: 'utf8', input: JSON.stringify({ transcript_path: t, ...bash('npm test') }) });
    expect(r.status).toBe(2);
  });
});
