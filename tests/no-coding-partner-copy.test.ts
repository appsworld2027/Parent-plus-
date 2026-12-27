// QA-DEF-2907 leftover (P28, 6 Dec): coach-facing errors never mention a "coding partner" or a "setup script".
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { feeFailure } from '../src/fees/service';
import { observationFailure } from '../src/observations/service';
const COPY = /^This needs an update on our side\. Please try again later\. Reference: /;
describe('no developer wording in coach-facing copy', () => {
  it('fees and observations: a missing server update has plain copy with the reference', () => {
    for (const code of ['42703', '42883', 'PGRST202']) {
      expect(feeFailure({ code }, 'x')).toMatch(COPY);
      expect(observationFailure({ code }, 'x')).toMatch(COPY);
    }
  });
  it('the app shell (settings card) has no "coding partner" wording', () => {
    for (const f of ['App.tsx', 'src/earlier/EarlierApp.tsx', 'src/fees/service.ts', 'src/observations/service.ts']) expect(readFileSync(f, 'utf8'), f).not.toMatch(/coding partner|setup script/i);
  });
});
