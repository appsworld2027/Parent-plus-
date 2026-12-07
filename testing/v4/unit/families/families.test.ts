import { describe, expect, it } from 'vitest';
import { FamilyRow, heldNote, heldLine, inviteMessage, notConnected, parentPreview, summarizeFamilies, summaryLine, familyStatusLabel } from '../../../../src/roster/families';

const row = (id: string, name: string, status: FamilyRow['status'], held = 0, exp: string | null = null): FamilyRow => ({ student_id: id, student_name: name, status, link_id: null, request_id: null, held_count: held, oldest_held_expires_at: exp });
const NAMES = ['Ria', 'Aditya', 'Zoya', 'Kabir'];

describe('S-13 invite text carries no child content', () => {
  const text = inviteMessage('Meera', 'Creative Hands', 'a'.repeat(64));
  it('S-13 never contains a child name, feedback or progress words', () => {
    for (const n of NAMES) expect(text).not.toContain(n);
    expect(text).not.toMatch(/feedback|progress|photo|attendance|fee|owe|paid|allerg/i);
    expect(text).toContain('Meera'); // the coach, not a child
  });
  it('S-13 has fallbacks and no wa.me link of its own', () => {
    expect(inviteMessage('', '', 'c')).toBe('Hi! Your coach invites you to join their class on Parent Plus. Open the Parent workspace and use Connect a coach with this code: c');
    expect(text).not.toContain('wa.me');
  });
  it('S-13 v4 wording with a link: "invites you to join", "Open this link to connect", then the same single-use code; still no child content', () => {
    const linked = inviteMessage('Meera', 'Creative Hands', 'b'.repeat(64), 'https://coach.example.test/parent');
    // QA-PC-011 (PROVISIONAL, 7 Dec 2026): the same single-use code now rides in the link fragment (tap to open).
    expect(linked).toBe(`Hi! Meera invites you to join Creative Hands on Parent Plus. Open this link to connect: https://coach.example.test/parent#invite=${'b'.repeat(64)}`);
    for (const n of NAMES) expect(linked).not.toContain(n);
    expect(inviteMessage('Meera', 'Creative Hands', 'c', '  ')).toBe(inviteMessage('Meera', 'Creative Hands', 'c'));
  });
});
describe('families ring and lists', () => {
  const rows = [row('1', 'Ria', 'connected'), row('2', 'Aditya', 'invited', 2, '2026-12-20T00:00:00Z'), row('3', 'Zoya', 'left', 3), row('4', 'Kabir', 'not_invited', 0), row('5', 'Anu', 'requested', 2)];
  it('S-14 counts connected of active families and ignores children who left', () => {
    const s = summarizeFamilies(rows);
    expect(s).toMatchObject({ connected: 1, total: 4, heldUpdates: 4, heldFamilies: 2, percent: 25 });
    expect(summaryLine(s)).toBe('1 of 4 families connected');
    expect(heldLine(s)).toBe('4 updates held for 2 families.');
  });
  it('S-14 singular wording and empty list', () => {
    expect(heldLine({ connected: 0, total: 1, heldUpdates: 1, heldFamilies: 1, percent: 0 })).toBe('1 update held for 1 family.');
    expect(summarizeFamilies([])).toMatchObject({ total: 0, percent: 0 });
  });
  it('S-13 the not-connected list puts most held first, then name, and excludes connected and left', () => {
    expect(notConnected(rows).map(r => r.student_name)).toEqual(['Aditya', 'Anu', 'Kabir']);
  });
  it('status labels are the v4 words', () => {
    expect(familyStatusLabel('not_invited')).toBe('Not invited');
    expect(familyStatusLabel('requested')).toBe('Pending approval');
    expect(familyStatusLabel('connected')).toBe('Connected');
    expect(familyStatusLabel('left')).toMatch(/ended/);
  });
  it('S-14 held note says 30 days and counts days left', () => {
    expect(heldNote(0, null, new Date())).toBe('');
    expect(heldNote(2, '2026-12-20T00:00:00Z', new Date('2026-12-10T00:00:00Z'))).toBe('2 updates are held until this family connects (up to 30 days; the oldest expires in 10 days).');
    expect(heldNote(1, '2026-12-10T12:00:00Z', new Date('2026-12-10T00:00:00Z'))).toContain('1 update is held');
  });
});
describe('S-13 what this parent sees', () => {
  const up = [{ id: 'u1', kind: 'Class update', date: '2026-12-04', text: 'Great focus today.' }];
  it('shows nothing when not connected, and the held count', () => {
    expect(parentPreview({ status: 'invited', childName: 'Ria', className: 'Art', held: 2, delivered: up })).toEqual({ connected: false, held: 2, message: 'This family is not connected, so they see nothing. 2 updates are held.' });
    expect(parentPreview({ status: 'left', childName: 'Ria', className: 'Art', held: 0, delivered: up })).toMatchObject({ connected: false });
  });
  it('shows only this child, with the content-free banner words', () => {
    const p = parentPreview({ status: 'connected', childName: 'Ria', className: 'Art', held: 0, delivered: up });
    expect(p).toMatchObject({ connected: true, banner: 'New update from your coach', heading: 'Ria · Art', empty: null });
    expect(p.connected && p.footer).toBe('Only Ria’s information is shown. Nothing about other families.');
  });
  it('shows an empty state', () => {
    expect(parentPreview({ status: 'connected', childName: 'Ria', className: 'Art', held: 0, delivered: [] })).toMatchObject({ empty: 'No updates yet.' });
  });
});

import { readFileSync } from 'node:fs';
describe('S-13 the invite share message is built only by inviteMessage', () => {
  it('S-13 ParentLinkCard shares inviteMessage output and never interpolates the child name into the message', () => {
    const src = readFileSync('src/roster/ParentLinkCard.tsx', 'utf8');
    expect(src).toContain('inviteMessage(');
    const share = src.slice(src.indexOf('Share.share('), src.indexOf('Share.share(') + 160);
    expect(share).not.toMatch(/\$\{name\}/);
  });
});
