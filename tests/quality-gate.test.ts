// The end gate (.claude/hooks/quality-gate.sh): quicker, never weaker. Content that has not passed does not get through; content that has passed is not checked twice.
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readCode } from '../.github/workflows/affected.mjs';
import { jobs, jobsFor } from '../.claude/hooks/quality-gate.mjs';

// A small repository with the real gate. Each command writes its name to a list, and fails when the file it looks at holds "bad".
function repo({ packages = true } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'gate-')), out = mkdtempSync(join(tmpdir(), 'gate-out-')), list = join(out, 'ran');
  const git = (...a: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...a], { cwd: dir, encoding: 'utf8' });
  const put = (f: string, text: string) => { mkdirSync(join(dir, f, '..'), { recursive: true }); writeFileSync(join(dir, f), text); };
  git('init', '-q', '-b', 'work');
  cpSync('.claude/hooks/quality-gate.sh', join(dir, '.claude/hooks/quality-gate.sh')); cpSync('.claude/hooks/quality-gate.mjs', join(dir, '.claude/hooks/quality-gate.mjs')); cpSync('.claude/hooks/token-guard.mjs', join(dir, '.claude/hooks/token-guard.mjs')); cpSync('.github/workflows/affected.mjs', join(dir, '.github/workflows/affected.mjs'));
  put('say.mjs', "import{appendFileSync as a,readFileSync as r}from'node:fs';const[n,f,...x]=process.argv.slice(2);a(process.env.RAN,[n,...x].join(' ')+'\\n');if(process.env.SLOW)await new Promise(d=>setTimeout(d,+process.env.SLOW));if(r(f,'utf8').includes('bad')){console.log(n+' says bad');process.exit(1)}");
  put('package.json', JSON.stringify({ scripts: { check: 'npm run typecheck && npm test && npm run test:component && npm run check:docs', typecheck: 'node say.mjs types code.ts', test: 'node say.mjs unit code.ts', 'test:component': 'node say.mjs component code.ts', 'check:docs': 'node say.mjs docs a.md' } }));
  put('.gitignore', 'node_modules\n.env*\n'); put('code.ts', 'one'); put('a.md', 'text'); put('tests/reads.test.ts', "import{readFileSync}from'node:fs';readFileSync('a.md')"); put('tests/plain.test.ts', '1');
  if (packages) put('node_modules/.package-lock.json', '{}');
  git('add', '-A'); git('commit', '-qm', 'base'); git('update-ref', 'refs/remotes/origin/pilot/development', 'HEAD');
  const env = (more = {}) => ({ ...process.env, CLAUDE_PROJECT_DIR: dir, TMPDIR: out, RAN: list, QUALITY_GATE: '', ...more });
  return { dir, git, put, env, list,
    end: (more = {}, input = {}) => { rmSync(list, { force: true }); const r = spawnSync('bash', ['.claude/hooks/quality-gate.sh'], { cwd: dir, input: JSON.stringify({ session_id: 's1', ...input }), encoding: 'utf8', env: env(more) });
      return { code: r.status, err: r.stderr, out: r.stdout, ran: existsSync(list) ? readFileSync(list, 'utf8').trim().split('\n').sort() : [] }; } };
}
const kinds = (ran: string[]) => [...new Set(ran.map(l => l.split(' ')[0]))];
const ALL = ['component', 'docs', 'types', 'unit'];

describe('the end gate', () => {
  it('QG-01 the content of the integration branch is not checked again; one changed file of code brings everything', () => {
    const r = repo(); expect(r.end()).toMatchObject({ code: 0, ran: [] });
    r.put('code.ts', 'two'); const a = r.end(); expect(a.code, a.err).toBe(0); expect(kinds(a.ran)).toEqual(ALL);
  }, 60_000);
  it('QG-02 content that passed is not checked twice, also not after its commit; one more letter is', () => {
    const r = repo(); r.put('code.ts', 'two'); expect(r.end().ran.length).toBeGreaterThan(0);
    expect(r.end()).toMatchObject({ code: 0, ran: [] }); r.git('add', '-A'); r.git('commit', '-qm', 'x'); expect(r.end()).toMatchObject({ code: 0, ran: [] });
    r.put('code.ts', 'two!'); expect(kinds(r.end().ran)).toEqual(ALL);
  }, 60_000);
  it('QG-03 content that failed is refused every time and is never remembered as passed: not changed, not committed, not as a new file', () => {
    const r = repo(); r.put('code.ts', 'bad');
    for (let i = 0; i < 2; i++) { const a = r.end(); expect(a.code).toBe(2); expect(a.err).toContain('unit says bad'); expect(kinds(a.ran)).toContain('unit'); }
    r.git('commit', '-qam', 'x'); expect(r.end().code).toBe(2);
    r.put('code.ts', 'good'); expect(r.end().code).toBe(0); r.put('code.ts', 'bad'); expect(r.end().code).toBe(2);
    r.put('code.ts', 'good'); r.put('new.ts', '1'); expect(kinds(r.end().ran)).toEqual(ALL);
  }, 90_000);
  it('QG-03b an edit of the same length in the moment of the commit is seen (git tells it apart only by time)', () => {
    const r = repo(); r.put('code.ts', 'yes'); expect(r.end().code).toBe(0); r.git('commit', '-qam', 'x'); r.put('code.ts', 'bad'); expect(r.end().code).toBe(2);
  }, 60_000);
  it('QG-04 only text changed since content that passed: the document checks and the tests that read files, and a fault there is refused', () => {
    const r = repo(); r.put('a.md', 'other'); const a = r.end(); expect(a.code, a.err).toBe(0);
    expect(kinds(a.ran)).toEqual(['docs', 'unit']); expect(a.ran.filter(l => l.startsWith('unit')).every(l => l.includes('tests/reads.test.ts') && !l.includes('plain'))).toBe(true);
    r.put('a.md', 'bad'); expect(r.end().code).toBe(2);
  }, 60_000);
  it('QG-05 text on top of code that has not passed is no text change: everything runs, and the fault in the code is found', () => {
    const r = repo(); r.put('code.ts', 'bad'); r.git('commit', '-qam', 'x'); r.put('a.md', 'other');
    const a = r.end(); expect(a.code).toBe(2); expect(kinds(a.ran)).toContain('unit'); expect(a.err).toContain('unit says bad');
  }, 60_000);
  it('QG-06 a branch behind the integration branch counts from where it left; an unknown integration branch means everything', () => {
    const r = repo(); r.git('switch', '-qc', 'other'); r.put('code.ts', 'three'); r.git('commit', '-qam', 'x'); r.git('update-ref', 'refs/remotes/origin/pilot/development', 'HEAD'); r.git('switch', '-q', 'work');
    expect(r.end()).toMatchObject({ code: 0, ran: [] });
    r.git('update-ref', '-d', 'refs/remotes/origin/pilot/development'); expect(kinds(r.end().ran)).toEqual(ALL);
  }, 60_000);
  it('QG-07 a commit that came into the integration branch by a merge is not taken as passed', () => {
    const r = repo(); r.git('switch', '-qc', 'feature'); r.put('code.ts', 'bad'); r.git('commit', '-qam', 'half'); r.git('branch', 'half'); r.put('code.ts', 'fine'); r.git('commit', '-qam', 'rest');
    r.git('switch', '-q', 'work'); r.git('merge', '-q', '--no-ff', '-m', 'm', 'feature'); r.git('update-ref', 'refs/remotes/origin/pilot/development', 'HEAD'); r.git('switch', '-q', 'half');
    expect(r.end().code).toBe(2);
  }, 60_000);
  it('QG-08 without the packages it says so in one line, calls it no failed test, and does not let go', () => {
    const r = repo({ packages: false }); r.put('code.ts', 'two'); const a = r.end();
    expect(a.code).toBe(2); expect(a.err).toMatch(/NOT CHECKED: the packages are not installed\. Run: npm ci/); expect(a.err).not.toMatch(/FAILED/); expect(a.ran).toEqual([]);
  }, 60_000);
  it('QG-09 other packages or another local setting: what passed before does not count', () => {
    const r = repo(); r.put('code.ts', 'two'); r.end(); r.put('node_modules/.package-lock.json', '{"a":1}'); expect(kinds(r.end().ran)).toEqual(ALL);
    r.put('.env.local', 'A=1'); expect(kinds(r.end().ran)).toEqual(ALL);
  }, 60_000);
  it('QG-10 a check that takes too long is refused, not let through', () => {
    const r = repo(); r.put('code.ts', 'two'); const a = r.end({ SLOW: '20000', QUALITY_GATE_MINUTES: '0.03' });
    expect(a.code).toBe(2); expect(a.err).toContain('not finished'); expect(r.end().ran.length).toBeGreaterThan(0);
  }, 60_000);
  it('QG-11 content that changes during the check is not remembered as passed', async () => {
    const r = repo(); r.put('code.ts', 'two'); const run = spawn('bash', ['.claude/hooks/quality-gate.sh'], { cwd: r.dir, env: r.env({ SLOW: '2500' }), stdio: ['pipe', 'ignore', 'pipe'] }); run.stdin.end('{"session_id":"s1"}');
    let err = ''; run.stderr.on('data', d => { err += d; }); const code = new Promise(done => run.on('close', done));
    while (!existsSync(r.list)) await new Promise(d => setTimeout(d, 50));
    r.put('new.ts', '1'); expect(await code).toBe(2); expect(err).toContain('changed during the check'); expect(kinds(r.end().ran)).toEqual(ALL);
  }, 60_000);
  it('QG-12 after five rounds it lets the turn end as before, says that nothing passed, and still remembers nothing', () => {
    const r = repo(); r.put('code.ts', 'bad'); const all = [1, 2, 3, 4, 5, 6].map(() => r.end({ QUALITY_GATE_MAX_ROUNDS: '5' }));
    expect(all.map(a => a.code)).toEqual([2, 2, 2, 2, 2, 0]); expect(all[4]!.err).toContain('ai:blocked'); expect(JSON.parse(all[5]!.out).systemMessage).toMatch(/NOT PASSED/); expect(r.end().code).toBe(2);
  }, 120_000);
  it('QG-13 the same check by hand counts: npm run check:gate, then the end of the turn is at once', () => {
    const r = repo(); r.put('code.ts', 'two'); const byHand = spawnSync('node', ['.claude/hooks/quality-gate.mjs', '--run'], { cwd: r.dir, encoding: 'utf8', env: r.env() });
    expect(byHand.status, byHand.stderr).toBe(0); expect(r.end()).toMatchObject({ code: 0, ran: [] });
    expect(JSON.parse(readFileSync('package.json', 'utf8')).scripts['check:gate']).toBe('node .claude/hooks/quality-gate.mjs --run');
  }, 60_000);
  it('QG-14 everything means every command of npm run check, and the long ones in all their parts', () => {
    const check = JSON.parse(readFileSync('package.json', 'utf8')).scripts.check as string, made: string[] = jobs(check);
    for (const c of check.split(' && ')) {
      const mine = made.filter(j => j === c || j.startsWith(`${c} -- --shard=`)); expect(mine.length, c).toBeGreaterThan(0);
      if (mine.length > 1) expect(mine).toEqual(mine.map((_, i) => `${c} -- --shard=${i + 1}/${mine.length}`));
    }
    expect(made.length).toBeGreaterThan(check.split(' && ').length);
  });
  it('QG-15 the tests chosen for the rules hold the ones that lock them, and leave out those that read none', () => {
    const check = JSON.parse(readFileSync('package.json', 'utf8')).scripts.check, { all, list } = jobsFor(check, ['AGENTS.md', 'CLAUDE.md', '.claude/skills/using-superpowers/SKILL.md'], readCode('.')), said = list.join(' ');
    expect(all).toBe(false); for (const f of ['tests/superpowers-setup.test.ts', 'tests/docs-governance.test.ts']) expect(said, f).toContain(f);
    expect(said).not.toContain('tests/spotlight.test.ts'); for (const c of check.split(' && ').filter((c: string) => c.includes('check:'))) expect(list).toContain(c);
  });
  it('QG-21 code changed since content that passed: the types, the checks and the tests that depend on it, not everything; a fault there is refused', () => {
    const r = repo(); r.put('src/a.ts', '1'); r.put('src/b.ts', '1'); r.put('tests/a.test.ts', "import'../src/a'"); r.put('tests/component/b.test.tsx', "import'../../src/b'"); r.git('add', '-A'); r.git('commit', '-qm', 'x'); r.git('update-ref', 'refs/remotes/origin/pilot/development', 'HEAD');
    r.put('src/a.ts', '2'); const a = r.end(); expect(a.code, a.err).toBe(0); expect(a.ran).toEqual(['docs', 'types', 'unit tests/a.test.ts']);
    r.put('src/b.ts', '2'); expect(r.end().ran).toEqual(['component tests/component/b.test.tsx', 'docs', 'types']); // counted from what passed a moment ago
    r.put('src/a.ts', '3'); r.put('a.md', 'bad'); expect(r.end().code).toBe(2);
  }, 60_000);
  it('QG-22 E11 and code that no test reaches: everything', () => {
    const r = repo(); r.put('src/privacy/a.ts', '1'); expect(kinds(r.end().ran)).toEqual(ALL); const b = repo(); b.put('src/lonely.ts', '1'); expect(kinds(b.end().ran)).toEqual(ALL);
  }, 60_000);
  it('QG-16 Claude Code waits longer than the gate itself does, so a hook that is cut off never lets content through', () => {
    const hook = JSON.parse(readFileSync('.claude/settings.json', 'utf8')).hooks.Stop.flatMap((e: { hooks: { command: string; timeout: number }[] }) => e.hooks).find((h: { command: string }) => h.command.includes('quality-gate.sh'));
    const minutes = Number(/QUALITY_GATE_MINUTES \|\| (\d+)/.exec(readFileSync('.claude/hooks/quality-gate.mjs', 'utf8'))![1]);
    expect(hook.timeout).toBeGreaterThanOrEqual(minutes * 60 + 120); expect(minutes).toBeGreaterThanOrEqual(30);
  });
  it('QG-17 from 330,000 tokens the token hook refuses repairs, so the gate says "not passed" once, asks for it in the handover, and remembers nothing', () => {
    const r = repo(); r.put('code.ts', 'bad'); const transcript = join(r.list, '..', 't.jsonl');
    const at = (n: number) => { writeFileSync(transcript, JSON.stringify({ message: { usage: { input_tokens: n } } })); return { transcript_path: transcript }; };
    const a = r.end({}, at(330_000)); expect(a.code).toBe(2); expect(a.err).toMatch(/unit says bad[\s\S]*NOT PASSED[\s\S]*handover/);
    expect(r.end({}, at(331_000)).code).toBe(0); expect(r.end({}, at(329_999)).code).toBe(2); expect(r.end({}, at(329_999)).code).toBe(2);
  }, 90_000);
  it('QG-18 reached through a linked folder the gate still looks', () => {
    const r = repo(); r.put('code.ts', 'bad'); const link = `${r.dir}-link`; symlinkSync(r.dir, link);
    const a = spawnSync('bash', [join(link, '.claude/hooks/quality-gate.sh')], { cwd: link, input: '{}', encoding: 'utf8', env: r.env({ CLAUDE_PROJECT_DIR: link }) });
    expect(a.status).toBe(2); expect(a.stderr).toContain('unit says bad');
  }, 60_000);
  it('QG-19 refused before 330,000 and again after it: "not passed" is said once more there, then the end is let go aloud', () => {
    const r = repo(); r.put('code.ts', 'bad'); const transcript = join(r.list, '..', 't.jsonl');
    const at = (n: number) => { writeFileSync(transcript, JSON.stringify({ message: { usage: { input_tokens: n } } })); return { transcript_path: transcript }; };
    expect(r.end({}, at(325_000)).code).toBe(2); const a = r.end({}, at(331_000)); expect(a.code).toBe(2); expect(a.err).toMatch(/NOT PASSED[\s\S]*handover/);
    const b = r.end({}, at(332_000)); expect(b.code).toBe(0); expect(JSON.parse(b.out).systemMessage).toMatch(/NOT PASSED/);
  }, 90_000);
  it('QG-20 without a usable folder for temporary files it refuses once, then lets go aloud; it does not lock the session in', () => {
    const r = repo(); r.put('code.ts', 'bad'); const none = { TMPDIR: '/nonexistent/tmp' };
    expect(r.end(none, { stop_hook_active: false }).code).toBe(2);
    const b = r.end(none, { stop_hook_active: true }); expect(b.code).toBe(0); expect(JSON.parse(b.out).systemMessage).toMatch(/NOT PASSED/); expect(r.end().code).toBe(2);
  }, 60_000);
});
