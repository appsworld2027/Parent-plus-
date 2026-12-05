// V7 S-42 service leg: the coach screen calls the three workshop RPCs with exact arguments and fails closed on any unconfirmed answer.
import { describe, expect, it, vi } from 'vitest';
import { cancelWorkshopRpc, createWorkshopRpc, enrolRpc, formatRupees } from '../src/workshops/service';
const db = (data: unknown, error: unknown = null) => ({ rpc: vi.fn(async () => ({ data, error })) });
describe('workshops service', () => {
  it('WS-01 create sends whole paise and a client-made id, and returns the id', async () => {
    const d = db('w1'); const id = await createWorkshopRpc(d as never, 'a', { id: 'w1', title: ' Art camp ', startsOn: '2026-12-20', endsOn: '2026-12-22', capacity: 10, feeRupees: '1500', kitRupees: '200' });
    expect(id).toBe('w1'); expect(d.rpc).toHaveBeenCalledWith('create_workshop', { target_academy: 'a', workshop_id: 'w1', title_in: 'Art camp', starts_on_in: '2026-12-20', ends_on_in: '2026-12-22', capacity_in: 10, fee_paise_in: 150000, kit_fee_paise_in: 20000 });
  });
  it('WS-02 bad money or dates are refused before any call', async () => {
    const d = db('w1'); const base = { id: 'w1', title: 'x', startsOn: '2026-12-20', endsOn: '2026-12-22', capacity: 10, feeRupees: '1500', kitRupees: '' };
    await expect(createWorkshopRpc(d as never, 'a', { ...base, feeRupees: '-5' })).rejects.toThrow(/fee/i);
    await expect(createWorkshopRpc(d as never, 'a', { ...base, endsOn: '2026-12-19' })).rejects.toThrow(/end/i);
    await expect(createWorkshopRpc(d as never, 'a', { ...base, capacity: 0 })).rejects.toThrow(/capacity/i);
    expect(d.rpc).not.toHaveBeenCalled();
  });
  it('WS-03 enrol returns the separate fee and kit lines; an unconfirmed answer fails', async () => {
    const ok = db({ invoice_id: 'i', total_paise: 170000, lines: [{ kind: 'fee', amount_paise: 150000 }, { kind: 'kit', amount_paise: 20000 }] });
    const r = await enrolRpc(ok as never, 'a', 'w1', 's1', true, 'req1'); expect(r.total_paise).toBe(170000); expect(r.lines.map(l => l.kind)).toEqual(['fee', 'kit']);
    await expect(enrolRpc(db(null) as never, 'a', 'w1', 's1', true, 'req1')).rejects.toThrow(/not confirmed/i);
    await expect(enrolRpc(db(null, { message: 'This workshop is full' }) as never, 'a', 'w1', 's1', false, 'r')).rejects.toThrow(/full/i);
  });
  it('WS-04 cancel needs a reason and confirms in-app notices only, with no automatic refund', async () => {
    const d = db({ notified: 2, channels: ['in_app'], refunds: 0 });
    await expect(cancelWorkshopRpc(d as never, 'a', 'w1', ' ')).rejects.toThrow(/reason/i); expect(d.rpc).not.toHaveBeenCalled();
    const r = await cancelWorkshopRpc(d as never, 'a', 'w1', 'Tutor unwell'); expect(r).toEqual({ notified: 2, refunds: 0 });
    await expect(cancelWorkshopRpc(db({ notified: 2, channels: ['in_app', 'whatsapp'], refunds: 0 }) as never, 'a', 'w1', 'Tutor unwell')).rejects.toThrow(/not confirmed/i);
  });
  it('WS-05 rupee text is formatted from paise', () => { expect(formatRupees(170000)).toBe('₹1,700'); expect(formatRupees(0)).toBe('₹0'); });
});
