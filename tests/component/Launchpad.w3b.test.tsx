// @vitest-environment happy-dom
// ONB W3b (A11, R15; S08 S09 X02 X10): Step 3 Launchpad. Fictional data only; services are injected, no network.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/roster/service', () => ({ saveBatch: async () => {}, saveStudent: async () => {} }));
vi.mock('../../src/classes/service', () => ({ saveClass: async () => {} }));
vi.mock('react-native-safe-area-context', async () => { const R = await import('react'); return { SafeAreaInsetsContext: R.createContext(null), SafeAreaView: ({ children }: React.PropsWithChildren) => <div>{children}</div> }; });
import { Launchpad, type LaunchpadServices } from '../../src/onboarding/Launchpad';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement, root: Root, n = 0;
const text = () => host.textContent ?? '';
const byLabel = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement;
const input = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLInputElement;
const press = async (el: HTMLElement) => { await act(async () => { el.click(); }); };
const type = async (l: string, v: string) => { const el = input(l); const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; await act(async () => { Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); }); };
const wait = (ms: number) => act(async () => { await new Promise(r => setTimeout(r, ms)); });
const svc = (o: Partial<LaunchpadServices> = {}): LaunchpadServices => ({ saveBatch: vi.fn(async () => {}), saveStudent: vi.fn(async () => {}), saveClass: vi.fn(async () => {}), openUrl: vi.fn(async () => {}), ...o });
function mount(p: Partial<React.ComponentProps<typeof Launchpad>> & { services: LaunchpadServices }) {
  return act(async () => { root.render(<Launchpad academyId="a1" academyName="Fictional Academy" subject="Phonetics" coachName="Fictional Coach" onDone={() => {}} pulseMs={20} newId={() => `id-${++n}`} {...p} />); });
}
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); n = 0; });
afterEach(() => { act(() => root.unmount()); host.remove(); vi.useRealTimers(); });

describe('Launchpad cards (A11)', () => {
  it('shows the title, sub-line, two direct-tap cards, the Recommended tag and the footer; no radio, Skip or Finish', async () => {
    await mount({ services: svc() });
    expect(text()).toContain('Bring Fictional Academy to life'); expect(text()).toContain('Pick one to unlock your dashboard.');
    expect(byLabel('Create your first class')).not.toBeNull(); expect(byLabel('Add your first students')).not.toBeNull();
    expect(text()).toContain('Recommended'); expect(text()).toContain('Your dashboard unlocks after this step.');
    expect(host.querySelectorAll('[role=radio]').length).toBe(0);
    expect(text()).not.toMatch(/Skip|Finish/); expect(host.querySelector('[aria-label="Step 3 of 3"]')).not.toBeNull();
  });
  it('previews the class from the coach\'s own subject, with a fictional placeholder when there is none', async () => {
    await mount({ services: svc(), subject: 'Drawing' }); expect(host.querySelector('[data-testid="launchpad-class-preview"]')!.textContent).toBe('Drawing · Mon & Wed');
    await mount({ services: svc(), subject: '' }); expect(host.querySelector('[data-testid="launchpad-class-preview"]')!.textContent).toBe('Phonetics · Mon & Wed');
  });
});

describe('S09 create your first class', () => {
  it('saves the class and its first sessions, shows a check pulse (no confetti), then calls onDone("class")', async () => {
    // The test's own clock: on a busy machine the real 20 ms pulse could end before the "not yet" check.
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const services = svc(), onDone = vi.fn();
    await mount({ services, onDone });
    await press(byLabel('Create your first class'));
    expect(input('Class name').value).toBe('Phonetics class');
    await type('Class name', 'Phonetics'); await press(byLabel('Save class'));
    expect(services.saveBatch).toHaveBeenCalledWith('a1', { id: 'id-1', name: 'Phonetics', room: '', fee: '' });
    expect((services.saveClass as ReturnType<typeof vi.fn>).mock.calls.length).toBeGreaterThan(0);
    expect(host.querySelector('[data-testid="launchpad-pulse"]')).not.toBeNull(); expect(text()).toContain('Class saved'); expect(text()).not.toMatch(/confetti|🎉/i);
    expect(onDone).not.toHaveBeenCalled(); await act(async () => { vi.advanceTimersByTime(20); }); expect(onDone).toHaveBeenCalledWith('class');
  });
  it('keeps the gate passing when only the first sessions cannot be scheduled (the class itself is saved)', async () => {
    const services = svc({ saveClass: vi.fn(async () => { throw new Error('offline'); }) }), onDone = vi.fn();
    await mount({ services, onDone }); await press(byLabel('Create your first class')); await press(byLabel('Save class')); await wait(60);
    expect(onDone).toHaveBeenCalledWith('class');
  });
  it('X02 a double tap saves once', async () => {
    let release!: () => void; const gate = new Promise<void>(r => { release = r; });
    const services = svc({ saveBatch: vi.fn(async () => { await gate; }) });
    await mount({ services }); await press(byLabel('Create your first class'));
    await press(byLabel('Save class')); await press(host.querySelector('[data-testid="sticky-action"]') as HTMLElement);
    expect(services.saveBatch).toHaveBeenCalledTimes(1); await act(async () => { release(); }); 
  });
  it('failure: shows a calm message, keeps the entries, does not finish; retry reuses the same class id', async () => {
    const fail = vi.fn().mockRejectedValueOnce(new Error('private db detail')).mockResolvedValue(undefined); const services = svc({ saveBatch: fail }), onDone = vi.fn();
    await mount({ services, onDone }); await press(byLabel('Create your first class')); await type('Class name', 'Phonetics'); await press(byLabel('Save class'));
    expect(text()).toContain('Your class could not be saved. Your entries are still here; try again.'); expect(text()).not.toContain('private db detail');
    expect(onDone).not.toHaveBeenCalled(); expect(input('Class name').value).toBe('Phonetics');
    await press(byLabel('Save class')); await wait(60);
    expect(fail.mock.calls.map(c => (c as unknown[])[1])).toEqual([expect.objectContaining({ id: 'id-1' }), expect.objectContaining({ id: 'id-1' })]); expect(onDone).toHaveBeenCalledWith('class');
  });
  it('a duplicate class name (23505) gets its own plain line', async () => {
    const services = svc({ saveBatch: vi.fn(async () => { throw Object.assign(new Error('x'), { code: '23505' }); }) });
    await mount({ services }); await press(byLabel('Create your first class')); await press(byLabel('Save class'));
    expect(text()).toContain('A class with this name already exists.');
  });
  it('Save is disabled with no class name or no day', async () => {
    await mount({ services: svc() }); await press(byLabel('Create your first class')); await type('Class name', '   ');
    expect(host.querySelector('[data-testid="sticky-action"]')!.getAttribute('aria-disabled')).toBe('true');
    await type('Class name', 'Art'); expect(host.querySelector('[data-testid="sticky-action"]')!.getAttribute('aria-disabled')).not.toBe('true');
    for (const d of ['Mon', 'Wed']) await press(byLabel(d)); expect(host.querySelector('[data-testid="sticky-action"]')!.getAttribute('aria-disabled')).toBe('true');
  });
  it('Back from the form returns to the two cards without saving', async () => {
    const services = svc(); await mount({ services }); await press(byLabel('Create your first class')); await press(byLabel('Back'));
    expect(text()).toContain('Pick one to unlock your dashboard.'); expect(services.saveBatch).not.toHaveBeenCalled();
  });
});

describe('S08 add your first students', () => {
  it('saves each name with no class attached, then calls onDone("students")', async () => {
    const services = svc(), onDone = vi.fn();
    await mount({ services, onDone }); await press(byLabel('Add your first students'));
    await type('Student names, one per line', 'Aarav\nBela'); await press(byLabel('Save students')); await wait(60);
    expect(services.saveStudent).toHaveBeenCalledTimes(2);
    expect((services.saveStudent as ReturnType<typeof vi.fn>).mock.calls[0]).toEqual(['a1', expect.objectContaining({ id: 'id-1', name: 'Aarav', batches: [] })]);
    expect(services.saveBatch).not.toHaveBeenCalled(); expect(onDone).toHaveBeenCalledWith('students');
  });
  it('avatar previews follow the typed names', async () => {
    await mount({ services: svc() }); await press(byLabel('Add your first students')); await type('Student names, one per line', 'Zoya\nMeera');
    expect(host.querySelector('[data-testid="launchpad-avatars"]')!.textContent).toBe('ZMA');
  });
  it('a partial failure shows one calm line; retry does not duplicate the students already saved', async () => {
    const save = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('boom')).mockResolvedValue(undefined); const services = svc({ saveStudent: save }), onDone = vi.fn();
    await mount({ services, onDone }); await press(byLabel('Add your first students')); await type('Student names, one per line', 'Aarav\nBela'); await press(byLabel('Save students'));
    expect(text()).toContain('Some students could not be saved.'); expect(onDone).not.toHaveBeenCalled();
    await press(byLabel('Save students')); await wait(60);
    expect(save.mock.calls.map(c => (c as unknown[])[1] as { name: string }).map(d => d.name)).toEqual(['Aarav', 'Bela', 'Bela']); expect(onDone).toHaveBeenCalledWith('students');
  });
  it('Save is disabled with no names', async () => {
    await mount({ services: svc() }); await press(byLabel('Add your first students'));
    expect(host.querySelector('[data-testid="sticky-action"]')!.getAttribute('aria-disabled')).toBe('true');
  });
  it('the WhatsApp invite names the academy and the coach and carries no child name', async () => {
    const services = svc(); await mount({ services }); await press(byLabel('Add your first students')); await type('Student names, one per line', 'Aarav\nBela');
    await press(byLabel('Invite parents on WhatsApp'));
    const url = (services.openUrl as ReturnType<typeof vi.fn>).mock.calls[0][0] as string; const msg = decodeURIComponent(url.split('text=')[1]);
    expect(url.startsWith('https://wa.me/?text=')).toBe(true); expect(msg).toContain('Fictional Academy'); expect(msg).not.toMatch(/Aarav|Bela/);
  });
});

describe('X10 reduced motion', () => {
  it('with reduced motion the pulse is a static check (flag set) and still shows for the same time; no confetti either way', async () => {
    for (const reduced of [true, false]) {
      const onDone = vi.fn(); await act(async () => { root.render(<div />); }); await mount({ services: svc(), reducedMotion: reduced, onDone }); await press(byLabel('Create your first class')); await press(byLabel('Save class'));
      expect(host.querySelector('[data-testid="launchpad-pulse"]')!.getAttribute('data-reduced')).toBe(reduced ? 'true' : 'false');
      await wait(60); expect(onDone).toHaveBeenCalledTimes(1);
    }
  });
  it('the real pulse lasts one second', async () => { const m = await import('../../src/onboarding/Launchpad'); expect(m.PULSE_MS).toBe(1000); });
});
