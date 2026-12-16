// 1.09 wiring: assetLoaderFor returns the coach's saved persona.language for the image studio. Fictional data only.
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: { from: () => ({ select: () => ({ order: () => ({ range: async () => ({ data: [{ name: 'Riya' }], error: null }) }) }) }) } }));
import { assetLoaderFor } from '../../src/space/mount/service';

const client = (language: unknown) => ({
  rpc: async () => ({ data: { status: 'published', version: 2, token: 'a'.repeat(64), activity: 'Drawing', area: '', age_group: '', about: '', price_note: '' }, error: null }),
  from: () => { const b: Record<string, unknown> = {}; b.select = () => b; b.eq = () => b;
    b.maybeSingle = () => Promise.resolve({ data: { display_name: 'Ananya', avatar: {}, theme_key: null, coach_type: null, language, prefs: {} }, error: null }); return b; },
});
const load = (language: unknown) => assetLoaderFor({ client: client(language) as never, userId: 'coach-a', coachName: 'Ananya Rao', origin: 'https://coachplus.in' })();

describe('assetLoaderFor language', () => {
  it('a saved Hindi persona gives language hi', async () => { expect((await load('hi')).language).toBe('hi'); });
  it('English, missing or unknown gives en', async () => {
    for (const l of ['en', undefined, null, 'fr']) expect((await load(l)).language).toBe('en');
  });
});
