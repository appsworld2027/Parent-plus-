// W3.2 (8.11, 8.10): the live preview is the public component with a preview flag; the editor lists field errors. Fictional data only.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../../src/auth/client', () => ({ supabase: null }));
import { PublicViewV2 } from '../../../src/coachpage/PublicCoachPage';
import { PageEditorV2 } from '../../../src/coachpage/PageEditorV2';
import { emptyV2, type PublicPageV2 } from '../../../src/coachpage/pageV2';

const text = (h: string) => h.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
const page: PublicPageV2 = { coach_name: 'Fictional Coach', activity: 'Clay modelling', about: 'Weekend clay classes for young children, taught my way.', age_group: '4 to 7', area: 'Fictional Area', price_note: '',
  experience: '', qualifications: '', philosophy: 'Play first.', teaching_modes: ['home'], programmes: [{ name: 'Basics', outcomes: ['Pinch pots'] }], contact_channels: [], photo_url: null, theme_key: 'mint', pack: 'drawing', slug: null, timings: [] };
const v1 = { activity: page.activity, about: page.about, age_group: page.age_group, area: page.area, price_note: '' };
const ctx = { coachName: 'Fictional Coach', themeKey: 'mint' as const, pack: 'drawing', photoUrl: null, timings: [] };

describe('8.11 preview mode of the public component', () => {
  it('shows the same sections as the public page, with a preview banner and no live request form', () => {
    const live = renderToStaticMarkup(<PublicViewV2 state={{ page }} pageRef={{ kind: 'slug', ref: 'fictional-clay' }} />);
    const pre = renderToStaticMarkup(<PublicViewV2 state={{ page }} preview />);
    for (const x of ['Fictional Coach', 'Clay modelling', 'Programmes', 'Pinch pots', 'How I teach', 'Home tutoring', 'Play first.']) { expect(text(pre)).toContain(x); expect(text(live)).toContain(x); }
    expect(pre).toContain('data-testid="page-preview-banner"'); expect(live).not.toContain('page-preview-banner');
    expect(text(pre)).toContain('Preview: only you can see this');
    expect(text(pre)).toContain('Express interest'); expect(text(pre)).toContain('It is switched off in the preview.'); expect(text(live)).not.toContain('switched off in the preview');
  });
});

describe('8.10 in-app editor', () => {
  const render = (over = {}) => renderToStaticMarkup(<PageEditorV2 initial={{ v1, v2: { ...emptyV2(), philosophy: 'Play first.' } }} roster={['Fictional Child']} ctx={ctx} onSave={async () => {}} {...over} />);
  it('renders every field, the live preview and Save', () => {
    const h = render(), t = text(h);
    for (const x of ['Activity', 'About your classes', 'Age group', 'Area or city', 'Link name', 'Experience', 'Qualifications', 'Teaching philosophy', 'Online classes', 'Home tutoring', 'Programmes', 'Save draft']) expect(t).toContain(x);
    expect(h).toContain('data-testid="page-preview-banner"'); expect(h).toContain('data-testid="page-editor"');
  });
  it('shows field errors from the shared validators; Save stays tappable and refuses with a hint (V4 flow: click, then see the error)', () => {
    const h = render({ initial: { v1: { ...v1, about: 'Call 9876543210 for classes today please' }, v2: emptyV2() } });
    expect(h).toContain('data-testid="error-about"'); expect(text(h)).toContain('Fix the fields marked above before saving.'); expect(h).not.toContain('aria-disabled="true"');
    expect(text(render({ shared: true }))).toContain('Save changes');
  });
  it('8.01 marks prefilled fields as suggestions the coach can change', () => {
    const h = render({ prefilled: ['activity', 'about'] }); expect(text(h)).toContain('Suggested for you. Change anything.');
  });
});
