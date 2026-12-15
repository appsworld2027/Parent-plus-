// W3.2 (8.08, 8.03; D-V4P-13): the coach's own photo on the page: upload into the opaque folder, remove, signed preview, file picking. Fictional data only.
import { beforeEach, describe, expect, it, vi } from 'vitest';
const rpcCalls: [string, unknown][] = [], uploads: { path: string; opts: unknown }[] = []; let replies: Record<string, unknown> = {}; let uploadError: unknown = null; let setterError: unknown = null; let signed: { error: unknown; data: { signedUrl: string } | null } = { error: null, data: { signedUrl: 'https://example.test/signed/x.jpg' } };
vi.mock('../../src/auth/client', () => ({ supabase: {
  rpc: async (n: string, a: unknown) => { rpcCalls.push([n, a]); return { data: replies[n] ?? null, error: n === 'set_coach_page_photo' ? setterError : null }; },
  storage: { from: (bucket: string) => ({ upload: async (path: string, _b: unknown, opts: unknown) => { uploads.push({ path: `${bucket}/${path}`, opts }); return { error: uploadError }; }, createSignedUrl: async () => signed }) } } }));
const pick = vi.fn(); const asset = { uri: 'blob:fictional', mimeType: 'image/jpeg' };
vi.mock('expo-image-picker', () => ({ launchImageLibraryAsync: (o: unknown) => pick(o), requestMediaLibraryPermissionsAsync: async () => ({ granted: true }) }));
import { loadMyPageV2, pagePhotoUrl, removePagePhoto, savePagePhoto } from '../../src/coachpage/editorService';
import { pickPhotoBytes } from '../../src/coachpage/pickPhoto';

const v1 = { activity: 'Clay modelling', about: 'Weekend clay classes for young children, taught my way.', age_group: '4 to 7', area: 'Fictional Area', price_note: '' };
const mine = (photo: string | null) => ({ eligible: true, status: 'off', token: null, values: v1, photo_folder: 'f0lder', v2: { slug: '', photo_path: photo } });
beforeEach(() => { setterError = null; rpcCalls.length = 0; uploads.length = 0; uploadError = null; replies = { get_my_coach_page: mine(null), set_coach_page_photo: mine('f0lder/abc.jpg') }; signed = { error: null, data: { signedUrl: 'https://example.test/signed/x.jpg' } }; pick.mockReset(); });

describe('photo path in the editor data', () => {
  it('loadMyPageV2 carries photoPath (null when none)', async () => { expect((await loadMyPageV2()).photoPath).toBeNull(); replies.get_my_coach_page = mine('f0lder/abc.jpg'); expect((await loadMyPageV2()).photoPath).toBe('f0lder/abc.jpg'); });
  it('pagePhotoUrl signs the coach\'s own photo for the preview; a failure gives null (illustration stays)', async () => {
    expect(await pagePhotoUrl('f0lder/abc.jpg')).toBe('https://example.test/signed/x.jpg'); signed = { error: { message: 'x' }, data: null }; expect(await pagePhotoUrl('f0lder/abc.jpg')).toBeNull(); expect(await pagePhotoUrl(null)).toBeNull();
  });
});
describe('savePagePhoto / removePagePhoto (adapters for the photo picker)', () => {
  const photo = { bytes: new Uint8Array([1, 2, 3]), mime: 'image/jpeg' as const, ext: 'jpg' as const };
  it('uploads into the coach\'s opaque folder, then confirms "no children" on the server', async () => {
    expect(await savePagePhoto(photo, true)).toEqual({ ok: true });
    expect(uploads).toHaveLength(1); expect(uploads[0].path).toMatch(/^coach-photos\/f0lder\/[A-Za-z0-9_-]+\.jpg$/); expect(uploads[0].opts).toMatchObject({ contentType: 'image/jpeg', upsert: false });
    const set = rpcCalls.find(c => c[0] === 'set_coach_page_photo')!; expect(set[1]).toMatchObject({ p_no_children: true }); expect((set[1] as { p_path: string }).p_path).toMatch(/^f0lder\//);
  });
  it('a failed upload gives a plain message and never calls the server setter', async () => {
    uploadError = { message: 'quota' }; const r = await savePagePhoto(photo, true); expect(r.ok).toBe(false); expect((r as { message: string }).message).toMatch(/not saved/i);
    expect(rpcCalls.some(c => c[0] === 'set_coach_page_photo')).toBe(false);
  });
  it('no folder yet (page never saved) gives a plain message', async () => {
    replies.get_my_coach_page = { ...mine(null), photo_folder: null }; const r = await savePagePhoto(photo, true); expect(r.ok).toBe(false); expect((r as { message: string }).message).toMatch(/save your page first/i); expect(uploads).toHaveLength(0);
  });
  it('D-V4P-13: a photo without the "no children" confirmation is refused: false is forwarded as false, nothing is uploaded or set', async () => {
    const r = await savePagePhoto(photo, false); expect(r.ok).toBe(false); expect(uploads).toHaveLength(0); expect(rpcCalls.some(c => c[0] === 'set_coach_page_photo')).toBe(false);
  });
  it('a failed removal does not report ok', async () => {
    setterError = { message: 'denied' }; const r = await removePagePhoto(); expect(r.ok).toBe(false); expect((r as { message: string }).message).toMatch(/not removed/i);
  });
  it('remove clears the path with no confirmation needed', async () => {
    expect(await removePagePhoto()).toEqual({ ok: true }); expect(rpcCalls.at(-1)).toEqual(['set_coach_page_photo', { p_path: null, p_no_children: false }]);
  });
});
describe('pickPhotoBytes', () => {
  it('returns the chosen image bytes', async () => {
    pick.mockResolvedValue({ canceled: false, assets: [asset] }); vi.stubGlobal('fetch', async () => ({ ok: true, arrayBuffer: async () => new Uint8Array([9, 8, 7]).buffer }));
    expect([...(await pickPhotoBytes())!]).toEqual([9, 8, 7]); expect(pick.mock.calls[0][0]).toMatchObject({ mediaTypes: ['images'], allowsEditing: false });
  });
  it('cancelled, no asset or an unreadable file gives null', async () => {
    pick.mockResolvedValue({ canceled: true, assets: [] }); expect(await pickPhotoBytes()).toBeNull();
    pick.mockResolvedValue({ canceled: false, assets: [asset] }); vi.stubGlobal('fetch', async () => ({ ok: false })); expect(await pickPhotoBytes()).toBeNull();
    vi.stubGlobal('fetch', async () => { throw new Error('x'); }); expect(await pickPhotoBytes()).toBeNull();
  });
});
