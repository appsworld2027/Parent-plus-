// P156 QA round on #525 (items 2 to 5): aria-checked on the checkboxes, server field errors shown in the editor,
// the ListingScreen flag swap, and the preview coach name read from provider_profiles. Fictional data only.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
const flag = { enabled: false, ready: true };
vi.mock('../../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../../src/space/mount', () => ({ useSpaceFlag: () => flag }));
vi.mock('../../../src/ui/ActionFeedback', () => ({ useFeedbackMessage: () => [null, () => {}] }));
vi.mock('../../../src/coachpage/CoachPageCard', () => ({ CoachPageCard: () => <div data-testid="v4-coach-page-card" /> }));
vi.mock('../../../src/coachpage/PageEditorHost', () => ({ PageEditorHost: () => <div data-testid="v4plus-editor-host" /> }));
import { ListingScreen } from '../../../src/provider/ListingScreen';
import { PageEditorV2 } from '../../../src/coachpage/PageEditorV2';
import { loadProfileName } from '../../../src/coachpage/editorService';
import { emptyV2 } from '../../../src/coachpage/pageV2';

const v1 = { activity: 'Clay modelling', about: 'Weekend clay classes for young children, taught my way.', age_group: '4 to 7', area: 'Fictional Area', price_note: '' };
const ctx = { coachName: 'Fictional Coach', themeKey: 'mint' as const, pack: 'drawing', photoUrl: null, timings: [] };
const render = (over = {}) => renderToStaticMarkup(<PageEditorV2 initial={{ v1, v2: { ...emptyV2(), teaching_modes: ['home'] } }} roster={[]} ctx={ctx} onSave={async () => {}} {...over} />);

describe('QA item 2: checkbox state reaches the DOM', () => {
  it('sets aria-checked on every checkbox (react-native-web ignores accessibilityState)', () => {
    const h = render();
    expect(h).toContain('aria-checked="true"');
    expect(h).toContain('aria-checked="false"');
  });
});
describe('QA item 5: server field errors', () => {
  it('shows a server error on the field it names', () => {
    expect(render({ serverErrors: { about: 'Please remove the phone number.' } })).toContain('Please remove the phone number.');
  });
  it('shows nothing extra without server errors', () => { expect(render()).not.toContain('Please remove the phone number.'); });
});
describe('QA item 3: ListingScreen flag swap', () => {
  const page = () => renderToStaticMarkup(<ListingScreen onOpenProfile={() => {}} initialSection="page" />);
  it('shows the V4 CoachPageCard with the flag off', () => { flag.enabled = false; const h = page(); expect(h).toContain('v4-coach-page-card'); expect(h).not.toContain('v4plus-editor-host'); });
  it('shows the V4+ editor host with the flag on', () => { flag.enabled = true; const h = page(); expect(h).toContain('v4plus-editor-host'); expect(h).not.toContain('v4-coach-page-card'); });
  it('keeps the V4 card while the flag is still loading', () => { flag.enabled = true; flag.ready = false; expect(page()).toContain('v4-coach-page-card'); flag.ready = true; });
});
describe('QA item 4: preview coach name comes from provider_profiles', () => {
  const client = (data: unknown, error: unknown = null) => ({ from: (t: string) => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: t === 'provider_profiles' ? data : null, error }) }) }) }) });
  it('returns the trimmed profile name', async () => { expect(await loadProfileName(client({ name: '  Fictional Coach ' }) as never, 'u1')).toBe('Fictional Coach'); });
  it('returns null when the read fails, so the preview is labelled partial', async () => { expect(await loadProfileName(client(null, { message: 'x' }) as never, 'u1')).toBeNull(); expect(await loadProfileName(client({ name: '' }) as never, 'u1')).toBeNull(); });
});
