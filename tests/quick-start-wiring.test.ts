import { describe, expect, it } from 'vitest';
import { buildQuickStartDeps, todayInZone } from '../src/quickstart/wire';
function svc() { const calls: any[] = [];
  return { calls, s: {
    saveBatch: async (a: string, d: any) => { calls.push(['batch', a, d]); },
    saveStudent: async (a: string, d: any) => { calls.push(['student', a, d]); },
    saveClass: async (a: string, d: any, tz: string) => { calls.push(['class', a, d, tz]); },
  } }; }
describe('quick start wiring (slice A)', () => {
  it('QS-04 saves a free batch, an enrolled child and a class today in the academy timezone', async () => {
    const { calls, s } = svc(); const d = buildQuickStartDeps('acad', 'Asia/Kolkata', s, () => '2026-11-29');
    await d.saveBatch('b1', 'Saturday Art'); await d.saveChild('k1', 'Aarav', 'b1'); await d.saveClass('c1', 'b1', '16:30', '17:30');
    expect(calls[0]).toEqual(['batch', 'acad', { id: 'b1', name: 'Saturday Art', room: '', fee: '' }]);
    expect(calls[1][2]).toMatchObject({ id: 'k1', name: 'Aarav', batches: ['b1'], guardian: '', email: '', phone: '' });
    expect(calls[2]).toEqual(['class', 'acad', { id: 'c1', batch: 'b1', startDate: '2026-11-29', startTime: '16:30', endDate: '2026-11-29', endTime: '17:30', room: '', status: 'scheduled' }, 'Asia/Kolkata']);
  });
  it('QS-05 a service failure propagates so the runner can resume', async () => {
    const d = buildQuickStartDeps('a', 'Asia/Kolkata', { ...svc().s, saveBatch: async () => { throw new Error('net'); } }, () => '2026-11-29');
    await expect(d.saveBatch('b', 'x')).rejects.toThrow('net');
  });
  it('QS-04 the date is read when the class is saved, not when the screen opened', async () => {
    const { calls, s } = svc(); let day = '2026-11-29'; const d = buildQuickStartDeps('a', 'UTC', s, () => day);
    day = '2026-11-30'; await d.saveClass('c', 'b', '09:00', '10:00'); expect(calls[0][2].startDate).toBe('2026-11-30');
  });
  it('todayInZone uses the academy timezone, not the device', () => {
    const t = new Date('2026-11-29T20:00:00Z');
    expect(todayInZone('Asia/Kolkata', t)).toBe('2026-11-30'); expect(todayInZone('UTC', t)).toBe('2026-11-29');
  });
});
