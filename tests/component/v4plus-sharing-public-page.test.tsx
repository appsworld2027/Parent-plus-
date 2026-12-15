// QA P145 on #462 (FIX FIRST 3): the public page already holds the published coach name, so it passes it to the enquiry
// form; a guest's visit then makes ONE get_shared_coach_page call, not two (the form would otherwise load the page again).
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
const seen: Record<string, unknown>[] = [];
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/visitors/VisitorForm', () => ({ VisitorForm: (p: Record<string, unknown>) => { seen.push(p); return null; } }));
import { PublicView } from '../../src/coachpage/PublicCoachPage';

const page = { coach_name: 'Fictional Asha', activity: 'Drawing', about: 'Drawing classes for young learners, step by step.', age_group: 'Ages 6 to 8', area: 'Fictional Nagar', price_note: '' };
const token = 'a'.repeat(64);

describe('public page hands the published coach name to the enquiry form', () => {
  it('VisitorForm receives coachName from the page it already loaded', () => {
    seen.length = 0;
    renderToStaticMarkup(<PublicView state={{ page }} token={token} />);
    expect(seen).toHaveLength(1);
    expect(seen[0]).toMatchObject({ token, coachName: 'Fictional Asha' });
  });
});
