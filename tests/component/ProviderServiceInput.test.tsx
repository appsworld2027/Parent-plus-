// QA-DEF-2404 / QA-DEF-2405: the provider service sends a normalised phone and never uploads a file whose bytes do not match its type. Fictional data.
import { beforeEach, describe, expect, it, vi } from 'vitest';
const db = vi.hoisted(() => { const upload = vi.fn(); return { upload, rpc: vi.fn(), auth: { getSession: vi.fn() }, storage: { from: () => ({ upload }) } }; });
vi.mock('../../src/auth/client', () => ({ supabase: db }));
vi.mock('expo-document-picker', () => ({ getDocumentAsync: vi.fn() }));
import { saveProfile, uploadDocument } from '../../src/provider/service';
beforeEach(() => { vi.clearAllMocks(); db.rpc.mockResolvedValue({ data: {}, error: null }); db.upload.mockResolvedValue({ error: null }); db.auth.getSession.mockResolvedValue({ data: { session: { user: { id: 'u1' } } } }); });
describe('provider service input', () => {
  it('saveProfile sends +91 spaced numbers as 10 digits', async () => {
    await saveProfile({ name: 'Asha Rao', phone: '+91 90000 00024', bio: 'x'.repeat(30), sports: 'Football', experience: '6' });
    expect(db.rpc).toHaveBeenCalledWith('save_provider_profile', expect.objectContaining({ p_phone: '9000000024' }));
  });
  it('uploadDocument refuses a text file named .png before any storage call', async () => {
    const file = { name: 'not-an-image.png', mime: 'image/png', size: 19, read: async () => new TextEncoder().encode('not an image at all') };
    await expect(uploadDocument('photo_id', file)).rejects.toThrow(); expect(db.upload).not.toHaveBeenCalled(); expect(db.rpc).not.toHaveBeenCalled();
  });
  it('uploadDocument stores a real PNG once', async () => {
    const file = { name: 'id.png', mime: 'image/png', size: 8, read: async () => new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) };
    await uploadDocument('photo_id', file); expect(db.upload).toHaveBeenCalledTimes(1); expect(db.rpc).toHaveBeenCalledWith('register_provider_document', expect.objectContaining({ p_kind: 'photo_id' }));
  });
});
