// Gate G2 executable checks beyond the splitter (P30): audio and transcripts never in logs; retention job contract.
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ROOT, readText } from '../helpers';

const walk = (dir: string): string[] => readdirSync(dir).flatMap(n => { const p = join(dir, n); return statSync(p).isDirectory() ? (n === 'node_modules' ? [] : walk(p)) : [p]; });

describe('G2 audio and transcripts never reach logs', () => {
  it('S-24 no console.* call in voice code or the voice-draft function mentions audio, transcript, text or draft', () => {
    const files = [...walk(join(ROOT, 'supabase/functions/voice-draft')), ...walk(join(ROOT, 'src/voice'))].filter(f => /\.(ts|tsx)$/.test(f));
    const bad: string[] = [];
    for (const f of files) readFileSync(f, 'utf8').split('\n').forEach((l, i) => { if (/console\.(log|info|warn|error|debug)\(/.test(l) && /audio|transcript|text|draft|blob|name/i.test(l)) bad.push(`${relative(ROOT, f)}:${i + 1}: ${l.trim()}`); });
    expect(bad).toEqual([]);
  });
});

describe('G2 retention contract (static; the behavioural test is tests/voice-notes-database.test.ts)', () => {
  const sql = () => readText('supabase/candidates/202612040010_voice_notes.sql');
  it('S-24 audio expires after 24 hours and drafts after 7 days by default', () => {
    expect(sql()).toMatch(/expires_at timestamptz not null default now\(\) \+ interval '24 hours'/);
    expect(sql()).toMatch(/expires_at timestamptz not null default now\(\) \+ interval '7 days'/);
  });
  it('S-24 the purge job is callable by service_role only', () => {
    const s = sql();
    expect(s).toMatch(/revoke all on function public\.purge_expired_voice_data\(\) from public, anon, authenticated/);
    expect(s).toMatch(/grant execute on function public\.purge_expired_voice_data\(\) to service_role/);
  });
  it('S-24 discarding a note queues the audio blob for deletion', () => {
    expect(sql()).toMatch(/voice_object_deletions/);
    expect(sql()).toMatch(/audio_deleted_at/);
  });
});
