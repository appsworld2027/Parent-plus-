// S-39 Announcement: counts, unconnected children, send once, retry failed only. Fictional data (12 children, 9 connected).
import { describe, expect, it } from 'vitest';
import { checkAnnouncementText, planAnnouncement, retryFailed, sendAnnouncement } from '../../../../src/messages/announcementSend';

const kids = Array.from({ length: 12 }, (_, i) => ({ id: `c${i + 1}`, name: ['Aarav', 'Ria', 'Kiara', 'Dev', 'Meera', 'Isha', 'Neel', 'Tara', 'Omar', 'Zoya', 'Lev', 'Anya'][i], connected: i < 9 }));
const failing = new Set(['c2', 'c5']);
const mk = () => { const log: string[] = []; return { log, deliver: async (id: string) => { log.push(id); return !failing.has(id); } }; };

describe('S-39 announcement', () => {
  it('S-39 shows recipient count and unconnected children (names are for the coach only)', () => {
    const p = planAnnouncement('Class moves to 5 pm on Saturday.', kids); expect(p.ok).toBe(true);
    if (p.ok) { expect(p.recipients.length).toBe(9); expect(p.unconnected.map(c => c.id)).toEqual(['c10', 'c11', 'c12']); }
  });
  it('S-39 empty text, over-long text and unfilled {template} are refused', () => {
    expect(checkAnnouncementText('  ')).not.toBeNull(); expect(checkAnnouncementText('x'.repeat(501))).not.toBeNull();
    expect(checkAnnouncementText('Hello {parent_name}, class is at {time}')).toMatch(/fill|placeholder/i); expect(planAnnouncement('Hi {time}', kids).ok).toBe(false);
  });
  it('S-39 a group text never names a child', () => { const names = kids.map(k => k.name); expect(checkAnnouncementText('Well done Ria today', names)).toMatch(/child/i); expect(checkAnnouncementText('Class at 5 pm', names)).toBeNull(); expect(planAnnouncement('Well done Ria today', kids).ok).toBe(false); });
  it('S-39 sends once per announcement key: a second send does not deliver again', async () => {
    const p = planAnnouncement('Class at 5 pm', kids); if (!p.ok) throw new Error(); const m = mk();
    const a = await sendAnnouncement(p, 'key-1', m.deliver, new Map()); expect(a.delivered.length).toBe(7); expect(a.failed.sort()).toEqual(['c2', 'c5']);
    const store = a.store; const b = await sendAnnouncement(p, 'key-1', m.deliver, store); expect(b.delivered.length).toBe(7); expect(m.log.filter(x => x === 'c1').length).toBe(1);
  });
  it('S-39 retry sends only to failed deliveries, never to delivered', async () => {
    const p = planAnnouncement('Class at 5 pm', kids); if (!p.ok) throw new Error(); const m = mk();
    const a = await sendAnnouncement(p, 'key-2', m.deliver, new Map()); m.log.length = 0; failing.clear();
    const r = await retryFailed(p, 'key-2', m.deliver, a.store); failing.add('c2'); failing.add('c5');
    expect(m.log.sort()).toEqual(['c2', 'c5']); expect(r.failed).toEqual([]); expect(r.delivered.length).toBe(9);
  });
  it('S-39 a throwing delivery counts as failed, not as sent', async () => {
    const p = planAnnouncement('Class at 5 pm', kids); if (!p.ok) throw new Error();
    const a = await sendAnnouncement(p, 'key-3', async id => { if (id === 'c1') throw new Error('net'); return true; }, new Map()); expect(a.failed).toEqual(['c1']);
  });
});
