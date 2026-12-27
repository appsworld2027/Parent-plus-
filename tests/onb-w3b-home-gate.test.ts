// ONB W3b (R15, S10, S18): the Home gate and the Launchpad's pure helpers. Fictional data only; no I/O (deps are injected).
import { describe, expect, it, vi } from 'vitest';
import { checkHomeGate, recallSubject, rememberSubject, rosterHasContent, setOnboardingStep, type GateDeps } from '../src/onboarding/homeGate';
import { classPreview, dayLabels, inviteMessage, parseStudentNames, previewInitials, subjectLabel, newUuid, MAX_LAUNCHPAD_STUDENTS } from '../src/onboarding/launchpadModel';

const live = { archived_at: null }, gone = { archived_at: '2026-12-01T00:00:00Z' };
const deps = (o: Partial<GateDeps> = {}): GateDeps => ({ role: 'owner', rpcReady: async () => ({ data: null, error: { code: 'PGRST202' } }), roster: async () => ({ batches: [], students: [] }), ...o });

describe('rosterHasContent', () => {
  it('is false for an empty roster and for archived rows only', () => {
    expect(rosterHasContent({ batches: [], students: [] })).toBe(false);
    expect(rosterHasContent({ batches: [gone], students: [gone] })).toBe(false);
  });
  it('is true for one live class or one live student', () => {
    expect(rosterHasContent({ batches: [live], students: [] })).toBe(true);
    expect(rosterHasContent({ batches: [], students: [live] })).toBe(true);
  });
});

describe('checkHomeGate', () => {
  it('S18: a coach or admin in someone else\'s academy never sees the Launchpad (assigned batch path)', async () => {
    const rpc = vi.fn(); const roster = vi.fn();
    for (const role of ['coach', 'admin'] as const) expect(await checkHomeGate(deps({ role, rpcReady: rpc, roster }))).toEqual({ ready: true, source: 'staff' });
    expect(rpc).not.toHaveBeenCalled(); expect(roster).not.toHaveBeenCalled();
  });
  it('a server step of done is final: Home opens even if every class was archived later', async () => {
    const rpc = vi.fn(); expect(await checkHomeGate(deps({ serverStep: async () => 'done', rpcReady: rpc }))).toEqual({ ready: true, source: 'server-done' }); expect(rpc).not.toHaveBeenCalled();
    expect(await checkHomeGate(deps({ serverStep: async () => 'launchpad' }))).toEqual({ ready: false, source: 'roster' });
    expect(await checkHomeGate(deps({ serverStep: async () => { throw new Error('offline'); } }))).toEqual({ ready: false, source: 'roster' });
  });
  it('uses coach_home_ready when it answers a boolean', async () => {
    expect(await checkHomeGate(deps({ rpcReady: async () => ({ data: true, error: null }) }))).toEqual({ ready: true, source: 'rpc' });
    expect(await checkHomeGate(deps({ rpcReady: async () => ({ data: false, error: null }) }))).toEqual({ ready: false, source: 'rpc' });
  });
  it('S10: an own academy with no class and no student is not ready (resume at Step 3)', async () => {
    expect(await checkHomeGate(deps())).toEqual({ ready: false, source: 'roster' });
  });
  it('falls back to the roster when the RPC is missing, errors with no code, or answers something that is not a boolean', async () => {
    const full = async () => ({ batches: [live], students: [] });
    expect(await checkHomeGate(deps({ roster: full }))).toEqual({ ready: true, source: 'roster' });
    expect(await checkHomeGate(deps({ roster: full, rpcReady: async () => ({ data: null, error: { message: 'bad request' } }) }))).toEqual({ ready: true, source: 'roster' });
    expect(await checkHomeGate(deps({ roster: full, rpcReady: async () => ({ data: {}, error: null }) }))).toEqual({ ready: true, source: 'roster' });
    expect(await checkHomeGate(deps({ roster: full, rpcReady: async () => { throw new TypeError('offline'); } }))).toEqual({ ready: true, source: 'roster' });
  });
  it('fails open to Home only when both checks fail (a network blip never traps an existing coach)', async () => {
    const r = await checkHomeGate(deps({ rpcReady: async () => { throw new Error('x'); }, roster: async () => { throw new Error('y'); } }));
    expect(r).toEqual({ ready: true, source: 'open-on-failure' });
  });
});

describe('setOnboardingStep (server step, best effort)', () => {
  it('sends the step and never throws when the function is missing or the network fails', async () => {
    const rpc = vi.fn(async () => ({ data: 'launchpad', error: null }));
    await setOnboardingStep(rpc, 'launchpad'); expect(rpc).toHaveBeenCalledWith('coach_onboarding_set', { p_step: 'launchpad' });
    await expect(setOnboardingStep(async () => ({ data: null, error: { code: '42883' } }), 'done')).resolves.toBeUndefined();
    await expect(setOnboardingStep(async () => { throw new Error('offline'); }, 'done')).resolves.toBeUndefined();
  });
});

describe('Launchpad preview from the coach\'s own data', () => {
  it('shows "Subject · Mon & Wed" for the coach\'s subject', () => {
    expect(classPreview('Phonetics', [1, 3])).toBe('Phonetics · Mon & Wed');
    expect(classPreview('Drawing', [1, 3, 5])).toBe('Drawing · Mon, Wed & Fri');
    expect(classPreview('Drawing', [6])).toBe('Drawing · Sat');
  });
  it('uses a fictional placeholder when there is no subject', () => {
    expect(classPreview('', [1, 3])).toBe('Phonetics · Mon & Wed');
    expect(classPreview('   ', [1, 3])).toBe('Phonetics · Mon & Wed');
  });
  it('orders days Monday first and ignores bad values', () => {
    expect(dayLabels([0, 3, 1, 9, 3])).toEqual(['Mon', 'Wed', 'Sun']);
  });
  it('subjectLabel prefers the typed Other subject, then the first chosen subject label', () => {
    expect(subjectLabel(['drawing'], '')).toBe('Drawing');
    expect(subjectLabel(['other'], 'Phonetics')).toBe('Phonetics');
    expect(subjectLabel([], '')).toBe('');
  });
  it('avatar previews are initials of the first names, at most 3', () => {
    expect(previewInitials(['Aarav', 'bela', '', 'Chitra', 'Dev'])).toEqual(['A', 'B', 'C']);
    expect(previewInitials([])).toEqual(['A', 'B', 'C']);
  });
});

describe('students and the WhatsApp invite', () => {
  it('parses one first name per line, trims, keeps order, caps the count', () => {
    expect(parseStudentNames(' Aarav \n\nBela  Rao\n')).toEqual({ names: ['Aarav', 'Bela Rao'], error: null });
    expect(parseStudentNames('   ').error).toMatch(/at least one/i);
    expect(parseStudentNames(Array.from({ length: MAX_LAUNCHPAD_STUDENTS + 1 }, (_, i) => `K${i}`).join('\n')).error).toMatch(/up to/i);
    expect(parseStudentNames('x'.repeat(101)).error).toMatch(/100/);
  });
  it('the invite text names the academy and never a child (no child content in WhatsApp)', () => {
    const msg = inviteMessage('Fictional Academy', 'Fictional Coach');
    expect(msg).toContain('Fictional Academy'); expect(msg).toContain('Fictional Coach');
    for (const child of ['Aarav', 'Bela', 'Chitra']) expect(msg).not.toContain(child);
    expect(inviteMessage('Fictional Academy', '')).toContain('Fictional Academy');
  });
});

describe('newUuid', () => {
  it('makes distinct version-4 ids without any native module', () => {
    const a = newUuid(), b = newUuid();
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/); expect(a).not.toBe(b);
  });
});

describe('remembered subject (Step 3 preview fallback)', () => {
  it('round-trips a subject label and never throws when storage fails', async () => {
    const m = new Map<string, string>(); const store = { getItem: async (k: string) => m.get(k) ?? null, setItem: async (k: string, v: string) => { m.set(k, v); } };
    await rememberSubject(store, '  Drawing '); expect(await recallSubject(store)).toBe('Drawing');
    await rememberSubject(store, '   '); expect(await recallSubject(store)).toBe('Drawing');
    const broken = { getItem: async () => { throw new Error('x'); }, setItem: async () => { throw new Error('x'); } };
    await expect(rememberSubject(broken, 'Art')).resolves.toBeUndefined(); expect(await recallSubject(broken)).toBe('');
  });
});

describe('WhatsApp share link (R-G2 invite use)', () => {
  it('builds a recipient-less wa.me link from the invite text and refuses empty text', async () => {
    const { whatsappShareLink } = await import('../src/outbound/familyWhatsapp');
    expect(whatsappShareLink(inviteMessage('Fictional Academy', 'Fictional Coach'))).toMatch(/^https:\/\/wa\.me\/\?text=/);
    expect(whatsappShareLink('   ')).toBeNull();
  });
});
