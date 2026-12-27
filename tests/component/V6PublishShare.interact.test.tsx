// @vitest-environment happy-dom
// V6.5 section 4.1, CHG-18 to 20, V6-R-66: publish, celebrate, share. Every row of "Publish and unpublish" and the ways out of "Share". Fictional data only.
import React, { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { button, coach, mount, press, show, shell, text } from './v6LookHarness';

vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
const io = vi.hoisted(() => ({ publish: vi.fn(), unpublish: vi.fn(), added: vi.fn(async () => true), left: [] as string[], gone: vi.fn(async () => false), made: vi.fn(async (): Promise<unknown> => 'none'), over: vi.fn(async () => 'shared'), failed: undefined as unknown, role: 'owner', data: null as any, reload: vi.fn(async () => undefined), open: vi.fn(), copy: vi.fn(), sheet: vi.fn(), file: vi.fn(), calm: false }));
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ academy: { id: 'a1', role: io.role }, session: null }) }));
vi.mock('react-native-svg', async real => ({ ...(await real<Record<string, unknown>>()), RadialGradient: () => null, Ellipse: () => null, SvgXml: () => null }));
vi.mock('../../src/v6/shell/registry', () => ({ lanes: {} }));
vi.mock('../../src/v6/classes/lesson', () => ({ useCourse: () => ({ pack: null }) }));
vi.mock('../../src/v6/identity/useIdentity', () => ({ useIdentity: () => ({ data: io.failed ? undefined : io.data, failed: io.failed, reload: io.reload, retry: vi.fn() }) }));
vi.mock('../../src/v6/identity/actions', () => ({ publish: io.publish, unpublish: io.unpublish, showNewClasses: io.added, copy: io.copy, shareLink: io.sheet, shareFile: io.file, pageGone: io.gone, makeFile: io.made, handOver: io.over, notedLeftOut: (now?: string[]) => (now ? (io.left = now) : io.left) }));
vi.mock('../../src/v6/identity/channels', () => ({ openPageIn: io.open }));
vi.mock('../../src/ui/v6/reduced', async real => { const m = await real<Record<string, unknown>>(); return { ...m, useReducedMotion: () => io.calm }; });
import { PageScreen } from '../../src/v6/identity/PageScreen';
import { PageShare } from '../../src/v6/identity/PageShare';
import { Published } from '../../src/v6/identity/Published';
mount();

const URL_ = 'https://app.example.test/c/ananya-drawing', v1 = { activity: 'Drawing', about: '', age_group: '5 to 7', area: 'Indiranagar', price_note: '' }, v2 = { slug: 'ananya-drawing', experience: '', qualifications: '', philosophy: '', teaching_modes: [], programmes: [], contact_channels: [] };
const page = (live: boolean) => ({ my: { status: live ? 'shared' : 'off', token: live ? 'ab'.repeat(32) : null, v1, v2, removed: [] }, names: [], members: 2, live, published: null, timings: [{ label: 'Beginners', day: 'Mon', time: '16:00', minutes: 60, seats: null }], batches: [], adds: [], url: live ? URL_ : null, origin: 'https://app.example.test' });
const s = shell as unknown as Record<string, ReturnType<typeof vi.fn>>;
beforeEach(() => { Object.assign(shell, { toast: vi.fn(), replace: vi.fn(), earlier: vi.fn(), leave: (f: () => void) => f(), hold: vi.fn(), route: 'page', params: {} }); io.data = page(false); io.left = []; io.failed = undefined; io.gone.mockResolvedValue(false); io.role = 'owner'; io.calm = false; io.reload.mockImplementation(async () => undefined); });
afterEach(() => { vi.useRealTimers(); });
const went = () => s.go.mock.calls.map(c => c[0]), said = () => s.toast.mock.calls.map(c => c[0]);
const PUBLISH = 'Publish my page';

describe('Your page', () => {
  it('a draft: the parent’s own page with one bar under it (CHG-20)', async () => {
    await show(<PageScreen />); for (const w of ['Your page', 'This is how parents will see it', 'About the programme', 'Interested in Coach Ananya’s classes?', 'No account needed.', 'Happy with it?', 'Only you can see it until you publish.']) expect(text()).toContain(w);
    for (const gone of ['Open as a parent sees it', 'Share it', 'Unpublish']) expect(text()).not.toContain(gone);
  });
  it('live: Unpublish and Share', async () => {
    io.data = page(true); await show(<PageScreen />); for (const w of ['Live · this is what parents see', 'Your page is live', 'Anyone with your link can see it.', 'app.example.test/c/ananya-drawing']) expect(text()).toContain(w); expect(text()).not.toContain(PUBLISH);
    await press('Share'); expect(went()).toEqual(['pubshare']);
  });
  it('staff who may not publish', async () => { io.role = 'coach'; await show(<PageScreen />); expect(text()).toContain('Your academy looks after this'); expect(text()).not.toContain(PUBLISH); });
});
describe('Publish', () => {
  it('the celebration comes only after the server says live; a second tap does nothing', async () => {
    let answer = (_: unknown) => undefined as void; io.publish.mockImplementation(() => new Promise(r => { answer = r as never; })); await show(<PageScreen />); await press(PUBLISH); await press(PUBLISH);
    expect(io.publish).toHaveBeenCalledTimes(1); expect(button(PUBLISH).getAttribute('aria-disabled')).toBe('true'); expect(went()).toEqual([]); await act(async () => { answer({ ok: true, replaced: [] }); }); expect(went()).toEqual(['published']);
  });
  it.each([['a detail that may not be public', { ok: false, fields: ['area'] }, 'Not published. Please check: area.', undefined], ['a refusal', { ok: false }, undefined, 'Your page was not changed. Try again.'], ['no answer, and it cannot be read', { ok: false, unknown: true }, undefined, 'We don’t know yet if your page changed. Check it here once you are back online.'], ['the coach had left', { ok: false, left: true }, undefined, undefined]])('no celebration: %s', async (_, answer, shown, toast) => {
    io.publish.mockResolvedValue(answer); await show(<PageScreen />); await press(PUBLISH); expect(went()).toEqual([]); expect(said()).toEqual(toast ? [toast] : []); if (shown) expect(text()).toContain(shown);
  });
  it('the message that names a detail opens its correction', async () => { io.publish.mockResolvedValue({ ok: false, fields: ['area'] }); await show(<PageScreen />); await press(PUBLISH); await press('Correct it'); expect(document.querySelector('[data-testid=v6-correct]')).toBeTruthy(); });
  it('a detail the page has no field for: named, without a correction that could not help', async () => { io.publish.mockResolvedValue({ ok: false, fields: ['slug'] }); await show(<PageScreen />); await press(PUBLISH); expect(text()).toContain('link name'); expect(text()).not.toContain('Correct it'); });
  it('some old words were left out: celebration, and the note stands on Your page afterwards', async () => {
    io.publish.mockResolvedValue({ ok: true, replaced: ['about'] }); await show(<PageScreen />); await press(PUBLISH); expect(went()).toEqual(['published']); io.data = page(true); await show(<PageScreen key="again" />); expect(text()).toContain('changed or left out: about your classes');
  });
  it('e-mail not confirmed: no celebration, and what to do, also where the page itself is not given (09, section 4.1; QA-DEF-15002)', async () => {
    const DO = 'Please verify your email address before continuing.'; io.publish.mockResolvedValue({ ok: false, unconfirmed: true }); await show(<PageScreen />); await press(PUBLISH); expect(went()).toEqual([]); expect(said()).toEqual([DO]);
    io.data = page(true); io.unpublish.mockResolvedValue('unconfirmed'); await show(<PageScreen key="live" />); await press('Unpublish'); expect(said().at(-1)).toBe(DO); io.failed = 'unconfirmed'; await show(<PageScreen key="closed" />); expect(text()).toContain(DO);
  });
  it('the coach leaves while it works: no celebration on another screen', async () => {
    let answer = (_: unknown) => undefined as void; io.publish.mockImplementation(() => new Promise(r => { answer = r as never; })); await show(<PageScreen />); await press(PUBLISH); await show(<></>); await act(async () => { answer({ ok: true, replaced: [] }); }); expect(went()).toEqual([]);
  });
  it('Unpublish promises only what is true: an address opens again, a page with only the long link loses it (V6-R-71)', async () => {
    const KEEPS = 'Your page is off. Its link opens again when you publish.', LOST = 'Your page is off. The old link no longer works.', token = 'ab'.repeat(32), now = page(true), guest = (slug: string | null) => ({ slug }) as never;
    for (const [published, slug, names, words] of [[guest('ananya-drawing'), 'ananya-drawing', [], KEEPS], [guest(null), '', [], LOST], [guest(null), 'chosen-later', [], LOST], [guest('ananya-drawing'), 'ananya-drawing', ['Ananya Iyer'], LOST], [null, 'ananya-drawing', [], KEEPS], [null, '', [], LOST]] as const) {
      s.toast.mockClear(); io.data = { ...now, published: published && { coach_name: 'Ananya', ...v1, ...v2, ...(published as object), photo_url: null, theme_key: null, pack: 'drawing', timings: [] }, my: { ...now.my, token, v2: { ...v2, slug } }, names }; io.unpublish.mockResolvedValue(true);
      await show(<PageScreen key={`${slug}${names}${words}${!published}`} />); await press('Unpublish'); expect(said(), `${slug} ${names}`).toEqual([words]);
    }
  });
  it.each([[true, 'Your page is off.'], [false, 'Your page was not changed.'], [null, 'We don’t know yet']])('Unpublish answers %s', async (answer, words) => { io.data = page(true); io.unpublish.mockResolvedValue(answer); await show(<PageScreen />); await press('Unpublish'); expect(said()[0]).toContain(words); expect(went()).toEqual([]); });
});
describe('Page published', () => {
  it('says so and moves on to sharing by itself after 4 seconds, once', async () => {
    vi.useFakeTimers(); await show(<Published />); expect(text()).toContain('Your page is published'); expect(text()).toContain('Well done, Coach Ananya. Your classes now have a home that parents can visit.'); expect(document.querySelector('[aria-label=Back]')).toBeNull();
    await act(async () => { vi.advanceTimersByTime(3900); }); expect(s.replace).not.toHaveBeenCalled(); await act(async () => { vi.advanceTimersByTime(200); }); expect(s.replace.mock.calls).toEqual([['pubshare']]);
  });
  it('a tap goes at once, and the clock does not go again', async () => { vi.useFakeTimers(); await show(<Published />); await press('Share it now'); await act(async () => { vi.advanceTimersByTime(9000); }); expect(s.replace.mock.calls).toEqual([['pubshare']]); });
  it('leaving stops it', async () => { vi.useFakeTimers(); await show(<Published />); await show(<></>); await act(async () => { vi.advanceTimersByTime(9000); }); expect(s.replace).not.toHaveBeenCalled(); });
  it('with reduced motion it waits for the tap', async () => { io.calm = true; vi.useFakeTimers(); await show(<Published />); await act(async () => { vi.advanceTimersByTime(9000); }); expect(s.replace).not.toHaveBeenCalled(); await press('Share it now'); expect(s.replace).toHaveBeenCalledTimes(1); });
});
describe('Share your page', () => {
  beforeEach(() => { io.data = page(true); });
  it('has the code, the three previews as buttons, the real address and the ways on (CHG-19)', async () => {
    await show(<PageShare />); for (const w of ['Share your page', 'Choose where parents will find you', 'Scan to open', 'How your post will look', 'Copy page link', 'app.example.test/c/ananya-drawing', 'More ways to share', 'Nothing is posted until you choose.', 'Hello! Here is my class page.', 'Join Drawing classes']) expect(text()).toContain(w);
    for (const [name, to] of [['Open QR code', 'qr'], ['More ways to share', 'share']]) { await press(name); expect(went().at(-1)).toBe(to); } await press('Back to Today'); expect(s.tab).toHaveBeenCalledWith('today'); expect(io.open).not.toHaveBeenCalled();
  });
  it.each([['WhatsApp', 'opened', 'WhatsApp opens with your page link. You choose who gets it'], ['Facebook', 'opened', 'Facebook opens with your page link. You choose where to post'], ['Facebook', 'opened-copied', 'Facebook opens with your page link. The words are copied: paste them in your post'], ['WhatsApp', 'copied', 'It did not open, so the link is copied. Paste it where you want to share it.'], ['WhatsApp', 'failed', 'Could not copy. Open your page and copy the address.'], ['WhatsApp', 'shared', undefined]])('%s, %s', async (app, answer, words) => {
    io.open.mockResolvedValue(answer); await show(<PageShare />); await press(`Share on ${app}`); expect(io.open.mock.calls[0].slice(0, 2)).toEqual([app.toLowerCase(), { url: URL_, origin: 'https://app.example.test', names: [] }]); expect(said()).toEqual(words ? [words] : []);
  });
  it('Instagram: the picture goes to the phone’s sheet; without one it is saved and the link copied', async () => {
    io.file.mockResolvedValue('shared'); await show(<PageShare />); await press('Share on Instagram'); expect(io.file.mock.calls[0][0]).toBe('story'); expect(said()).toEqual([]); expect(io.copy).not.toHaveBeenCalled();
    io.file.mockResolvedValue('saved'); await press('Share on Instagram'); expect(said()).toEqual(['Picture saved. Add it to your story in Instagram.']); expect(io.copy).toHaveBeenCalledWith(URL_);
    io.file.mockResolvedValue('none'); await press('Share on Instagram'); expect(said().at(-1)).toBe('Could not make that file. Try again.');
    io.file.mockResolvedValue({ unfit: 'area', onPage: true }); await press('Share on Instagram'); expect(said().at(-1)).toBe('Your area cannot be shown in public. Change it on your page.');
  });
  it('Instagram: the story is made as the screen opens, so the tap itself hands it over (C1)', async () => {
    const files = [{ name: 'story', blob: new Blob(['x']) }]; io.made.mockResolvedValue(files); await show(<PageShare />); await act(async () => undefined); expect(io.made.mock.calls.map((c: unknown[]) => c[0])).toEqual(['story']);
    act(() => { button('Share on Instagram').click(); expect(io.over).toHaveBeenCalledWith(files); }); await act(async () => undefined); expect(io.file).not.toHaveBeenCalled(); io.made.mockResolvedValue('none');
  });
  it('Copy page link: copied, else the phone’s sheet, else says so', async () => {
    io.copy.mockResolvedValue(true); await show(<PageShare />); await press('Copy page link'); expect(said()).toEqual(['Link copied']); expect(io.copy).toHaveBeenCalledWith(URL_);
    io.copy.mockResolvedValue(false); io.sheet.mockResolvedValue('failed'); await press('Copy page link'); expect(said().at(-1)).toContain('Could not copy.');
  });
  it('closed on another phone while this screen stood open: every way asks again, never says that the link went out, and Your page opens (QA-DEF-15003, C1)', async () => {
    io.gone.mockResolvedValue(true); io.file.mockResolvedValue('shared'); io.copy.mockResolvedValue(true); io.open.mockImplementation(async (_app, _page, _t, closed) => (await closed() ? 'closed' : 'opened')); await show(<PageShare />);
    for (const n of ['Share on WhatsApp', 'Share on Instagram', 'Share on Facebook', 'Copy page link']) await press(n);
    expect(io.gone.mock.calls).toEqual([[URL_], [URL_], [URL_], [URL_]]); expect(said()).toEqual(Array(4).fill('Publish your page to get a link to share.')); expect(went()).toEqual(['page', 'page', 'page', 'page']);
  });
  it('the page went off meanwhile: nothing is shared, and Your page opens', async () => { io.data = page(false); await show(<PageShare />); for (const n of ['Share on WhatsApp', 'Share on Instagram', 'Copy page link']) await press(n); expect(io.open).not.toHaveBeenCalled(); expect(io.file).not.toHaveBeenCalled(); expect(io.copy).not.toHaveBeenCalled(); expect(went()).toEqual(['page', 'page', 'page']); });
});
