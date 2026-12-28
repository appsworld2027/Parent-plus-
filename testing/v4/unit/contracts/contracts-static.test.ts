import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
// V4-CON-01..03: contracts stay pure (no UI, no I/O, no platform) and carry no child content fields.
const dir = 'src/contracts';
const files = readdirSync(dir).filter(f => f.endsWith('.ts') && f !== 'index.ts');
// Coach Plus V6.6 (10-V6.6-CHANGES 6.3, 6.4): what the coach's own app and our own server say to each other about a class. It has to hold the coach's words; nothing of it is a notice or leaves the app. Every other contract keeps the rule of V4-CON-03.
const V66 = ['classReview.ts', 'reviewAi.ts'], v4 = files.filter(f => !V66.includes(f));
describe('src/contracts static rules', () => {
  it('V4-CON-01 has the three contracts', () => { expect(v4.sort()).toEqual(['heldUpdate.ts', 'notificationPayload.ts', 'updateDelivery.ts']); });
  it('V4-CON-02 imports nothing (pure)', () => { for (const f of files) expect(readFileSync(`${dir}/${f}`, 'utf8'), f).not.toMatch(/^\s*import\s/m); });
  it('V4-CON-03 no record field holds child name or free text', () => {
    for (const f of v4) for (const n of ['childName', 'name', 'text', 'message', 'note', 'content', 'transcript', 'body\\??: string'])
      expect(new RegExp(`\\b${n}\\??:`).test(readFileSync(`${dir}/${f}`, 'utf8')), `${f} ${n}`).toBe(false);
  });
});
