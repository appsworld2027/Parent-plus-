// @vitest-environment happy-dom
// W1-T8: the coach previews the report, then taps "Send in app". No preview, no send button. No WhatsApp.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
const send = vi.hoisted(() => vi.fn(async (..._a: any[]) => ['h1']));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-fixed' }));
vi.mock('../../src/reports/sendReport', async () => ({ ...(await vi.importActual<object>('../../src/reports/sendReport')), sendMonthlyReportInApp: send }));
vi.mock('../../src/auth/client', async () => {
  const { fakeSupabase } = await import('../support/fakeSupabase');
  const now = new Date().toISOString();
  return { supabase: fakeSupabase(c => c.table === 'class_sessions' ? { data: [{ id: 's1', starts_at: now, status: 'held' }] } : c.table === 'attendance' ? { data: [{ session_id: 's1', status: 'present' }] } : { data: [] }).client };
});
import { MonthlyReportCard } from '../../src/reports/MonthlyReportCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
const sendButton = () => host.querySelector('[aria-label="Send report in app"]') as HTMLElement | null;
beforeEach(async () => {
  send.mockClear(); send.mockResolvedValue(['h1']); document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  await act(async () => { root.render(<MonthlyReportCard academy="a" academyName="Fictional Academy" timezone="Asia/Kolkata" student="s" name="Fictional Ria" disabled={false} />); });
});
afterEach(async () => { await act(async () => { root.unmount(); }); });
const prepare = async () => { await act(async () => { (host.querySelector('[aria-label^="Prepare"]') as HTMLElement).click(); }); await tick(); };
describe('MonthlyReportCard send in app', () => {
  it('SND-01 no send button until the report has been prepared and shown', () => { expect(sendButton()).toBeNull(); expect(send).not.toHaveBeenCalled(); });
  it('SND-02 after preview, Send in app delivers once and says so; no WhatsApp control', async () => {
    await prepare(); expect(sendButton()).not.toBeNull();
    await act(async () => { sendButton()!.click(); }); await tick();
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][1]).toMatchObject({ academy: 'a', student: 's', previewed: true });
    expect(host.textContent).toContain('Sent in the app');
    expect(host.querySelector('[aria-label*="WhatsApp"]')).toBeNull(); expect(sendButton()).toBeNull();
  });
  it('SND-03 a failed send shows an error, keeps the report and allows a retry', async () => {
    send.mockRejectedValueOnce({ code: 'XX000' }); await prepare();
    await act(async () => { sendButton()!.click(); }); await tick();
    expect(host.textContent).toContain('could not be sent'); expect(host.textContent).toContain('progress for Fictional Ria'); expect(sendButton()).not.toBeNull();
  });
  it('SND-04 what is sent is exactly the text on screen, including the optional next-step line', async () => {
    await prepare();
    const input = host.querySelector('input') as HTMLInputElement;
    await act(async () => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!; set.call(input, 'Colour mixing'); input.dispatchEvent(new Event('input', { bubbles: true })); }); await tick();
    await act(async () => { sendButton()!.click(); }); await tick();
    const sent = (send.mock.calls[0][1] as { text: string }).text;
    expect(sent).toContain('Colour mixing'); expect(host.textContent).toContain(sent.split('\n')[0]);
  });
});
