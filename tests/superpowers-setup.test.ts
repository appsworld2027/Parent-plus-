// Fails if the Superpowers skill copies, the SessionStart hook, or the rules that require them go missing.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const files = (dir: string): string[] => readdirSync(dir).flatMap(n => { const p = join(dir, n); return statSync(p).isDirectory() ? files(p) : [p]; });
const skills = readdirSync('.agents/skills').filter(n => statSync(join('.agents/skills', n)).isDirectory());

describe('Superpowers for Claude Code', () => {
  it('SP-01 every .agents skill folder exists in .claude/skills with every supporting file, byte for byte', () => {
    expect(skills.length).toBeGreaterThanOrEqual(14);
    for (const skill of skills) {
      expect(existsSync(`.claude/skills/${skill}/SKILL.md`), `${skill}/SKILL.md`).toBe(true);
      for (const f of files(join('.agents/skills', skill))) {
        const copy = f.replace('.agents/skills', '.claude/skills');
        expect(existsSync(copy), `missing ${copy}`).toBe(true);
        expect(readFileSync(copy).equals(readFileSync(f)), `differs ${copy}`).toBe(true);
      }
    }
  });
  it('SP-02 the existing session-handover skill is kept', () => { expect(readFileSync('.claude/skills/session-handover/SKILL.md', 'utf8')).toContain('Session handover'); });
  it('SP-03 settings.json loads using-superpowers on startup, resume, clear and compact, and keeps the Stop hook and permissions', () => {
    const s = JSON.parse(readFileSync('.claude/settings.json', 'utf8'));
    const entry = s.hooks.SessionStart.find((e: { hooks: { command: string }[] }) => e.hooks.some(h => h.command.includes('superpowers-session-start.sh')));
    expect(entry, 'SessionStart entry').toBeTruthy();
    for (const m of ['startup', 'resume', 'clear', 'compact']) expect(entry.matcher.split('|')).toContain(m);
    expect(JSON.stringify(s.hooks.Stop)).toContain('quality-gate.sh');
    expect(s.permissions.allow.length).toBeGreaterThan(10); expect(s.permissions.deny.length).toBeGreaterThan(3);
  });
  it('SP-04 the hook prints valid SessionStart JSON containing the using-superpowers skill', () => {
    const out = execFileSync('bash', ['.claude/hooks/superpowers-session-start.sh'], { env: { ...process.env, CLAUDE_PROJECT_DIR: process.cwd() }, encoding: 'utf8' });
    const j = JSON.parse(out).hookSpecificOutput;
    expect(j.hookEventName).toBe('SessionStart'); expect(j.additionalContext).toContain('Skill Priority'); expect(j.additionalContext).not.toMatch(/^---/);
  });
  it('SP-05 the hook is silent and harmless if the skill file is missing', () => {
    const out = execFileSync('bash', ['.claude/hooks/superpowers-session-start.sh'], { env: { ...process.env, CLAUDE_PROJECT_DIR: '/nonexistent-dir' }, encoding: 'utf8' });
    expect(out).toBe('');
  });
  it('SP-06 CLAUDE.md asks for a skill when it clearly fits, and names those for building; AGENTS.md and START_HERE.md say founder direction replaces the brainstorming wait', () => {
    const c = readFileSync('CLAUDE.md', 'utf8').toLowerCase();
    for (const t of ['clearly fits', 'writing-plans', 'test-driven-development', 'verification-before-completion']) expect(c, t).toContain(t);
    // Founder's efficiency rule E8 (30 Dec 2026): only when it clearly fits. The text loaded at every start says the same.
    for (const f of ['CLAUDE.md', 'AGENTS.md', '.claude/skills/using-superpowers/SKILL.md']) { expect(readFileSync(f, 'utf8'), f).toMatch(/clearly fits/); expect(readFileSync(f, 'utf8'), f).not.toMatch(/1% chance|name each skill/i); }
    for (const f of ['AGENTS.md', 'docs/product/coach-plus/START_HERE.md']) expect(readFileSync(f, 'utf8'), f).toMatch(/[Bb]rainstorming/);
    expect(readFileSync('AGENTS.md', 'utf8')).toContain('hard gates');
  });
});
