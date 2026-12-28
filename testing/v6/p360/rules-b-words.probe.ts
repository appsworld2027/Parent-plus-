// @ts-nocheck -- reads the checkout through the alias @tree
// P360, audit of the rules, part B: V6-R-40, 41 and 47. Wording and source files only, no network.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ownThings } from '@tree/tests/v6-own-nothing.test';

const files = (dir: string): string[] => readdirSync(dir).flatMap(f => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : [p]; });
const lines = () => files('src/library/data').filter(f => f.endsWith('.json')).flatMap(f => { const out: [string, string][] = []; const walk = (v: unknown, k: string) => { if (typeof v === 'string') out.push([`${f} ${k}`, v]); else if (v && typeof v === 'object') for (const [n, e] of Object.entries(v)) walk(e, `${k}.${n}`); }; walk(JSON.parse(readFileSync(f, 'utf8')), ''); return out; });
describe('R40', () => {
  const LIKE = /\b(looks?|looking) (just |exactly |a lot )?like (you|the coach|him|her)\b|\bresembl|\byour (own )?(face|portrait|likeness|caricature|cartoon|double|twin)\b|\b(this|that|it)(’|'| i)s (really )?you\b|\bdrawn (from|after) (you|your)\b|\bmade (from|to look like) (you|your photo)\b|\bcartoon you\b/i;
  it('the scan catches what it should', () => { for (const bad of ['An avatar that looks just like you', 'Your own portrait', 'That’s you!']) expect(LIKE.test(bad), bad).toBe(true); });
  it('no line of the whole library says a picture looks like the coach', () => { const all = lines(); expect(all.length).toBeGreaterThan(3000); expect(all.filter(([, v]) => LIKE.test(v))).toEqual([]); });
});
it('R47: no line of the whole library (first screens, themes and tones too) offers a make-up class', () => { expect(lines().filter(([, v]) => /make-?up class|make up (a|the|your) class|make up for (a|the) (missed )?class|arrange a make/i.test(v))).toEqual([]); });
it('R41: the V6 screens outside src/v6 hold nothing of their own', () => {
  const screens = ['src/onboarding/Welcome.tsx', 'src/onboarding/SetupV6.tsx', 'src/auth/AccountForm.tsx', 'src/auth/PasswordForm.tsx', ...files('src/v6/help')];
  const bad = Object.fromEntries(screens.map(f => [f, ownThings(readFileSync(f, 'utf8'), f)]).filter(([, b]) => b.length)); console.log(JSON.stringify(bad, null, 1)); expect(bad).toEqual({});
});
