// @vitest-environment happy-dom
// W3.3 slice 2: coach FAQ editor "Your answers for parents" (10.08). Compared with the V4+ prototype route 'faqEdit'.
// Behind the personalisedSpace flag (default off). Data through the FAQ service (RPCs of candidate 1840); fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { FaqEditor } from '../../src/faq/ui';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
type Mine = { drafts: Record<string, string>; published: Record<string, string>; page_published: boolean; unpublished_changes: boolean; removed: { intent: string; reason: string }[] };
const CHILD = 'Do not name children on anything parents or the public see.';

// In-memory stand-in for the three RPCs (behaviour of supabase/candidates/202612141840_coach_faq.sql, validator stubbed to a child-name check).
function fakeClient(start: Partial<Mine> = {}, opts: { failLoad?: boolean } = {}) {
  const st: Mine = { drafts: {}, published: {}, page_published: false, unpublished_changes: false, removed: [], ...start };
  const calls: { name: string; args?: unknown }[] = [];
  const errs = (d: Record<string, string>) => Object.fromEntries(Object.entries(d).filter(([, v]) => /Aarav/.test(v)).map(([k]) => [k, CHILD]));
  const view = () => ({ ...st, drafts: { ...st.drafts }, published: { ...st.published } });
  const client = {
    rpc: async (name: string, args?: Record<string, unknown>) => {
      calls.push({ name, args });
      if (name === 'get_my_coach_faq') return opts.failLoad ? { data: null, error: { message: 'offline' } } : { data: view(), error: null };
      if (name === 'save_coach_faq') { for (const [k, v] of Object.entries(args!.p_answers as Record<string, string>)) { if (v.trim()) st.drafts[k] = v; else delete st.drafts[k]; } return { data: { ...view(), field_errors: errs(st.drafts) }, error: null }; }
      if (name === 'publish_coach_faq') { const e = errs(st.drafts); if (Object.keys(e).length) return { data: { ...view(), published: false, field_errors: e }, error: null };
        st.published = { ...st.drafts }; st.removed = []; return { data: { ...view(), published: true, field_errors: {} }, error: null }; }
      return { data: null, error: { message: 'unknown rpc' } };
    },
  };
  return { client, calls, st };
}

let host: HTMLDivElement, root: Root;
const tick = () => act(async () => { await new Promise(r => setTimeout(r, 0)); });
const q = (label: string) => host.querySelector(`[aria-label="${label}"]`) as HTMLElement | null;
const press = async (label: string) => { const el = q(label); if (!el) throw new Error(`No control "${label}"`); await act(async () => { el.click(); }); await tick(); await tick(); };
const typeInto = async (label: string, v: string) => { const el = q(label) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')!.set!.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); };
const mount = async (el: React.ReactElement) => { await act(async () => { root.render(el); }); await tick(); await tick(); };
const value = (label: string) => (q(label) as HTMLTextAreaElement).value;
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });

describe('FaqEditor (10.08)', () => {
  it('renders nothing while the personalisedSpace flag is off', () => {
    expect(renderToStaticMarkup(<FaqEditor client={fakeClient().client} enabled={false} />)).toBe('');
  });
  it('loads the drafts into the three answers (fees, seats, what to bring) with the prototype placeholders', async () => {
    const f = fakeClient({ drafts: { fees: 'Fictional 1500 per month' } });
    await mount(<FaqEditor client={f.client} enabled defaultBring="A pencil and an apron." />);
    expect(host.textContent).toContain('Your answers for parents');
    expect(value('Fees')).toBe('Fictional 1500 per month'); expect(value('Seats')).toBe(''); expect(value('What to bring')).toBe('');
    expect(q('Seats')!.getAttribute('placeholder')).toBe('Leave empty to keep private');
    expect(q('What to bring')!.getAttribute('placeholder')).toBe('A pencil and an apron.');
    for (const l of ['Fees', 'Seats', 'What to bring']) expect(getComputedStyle(q(l)!).minHeight).toBe('44px');
  });
  it('page not published: "Save answers (draft)" saves drafts only, never publishes', async () => {
    const f = fakeClient();
    await mount(<FaqEditor client={f.client} enabled />);
    await typeInto('Seats', 'Ask about the 5 PM batch');
    await press('Save answers (draft)');
    expect(f.calls.map(c => c.name)).toEqual(['get_my_coach_faq', 'save_coach_faq']);
    expect(f.calls[1].args).toEqual({ p_answers: { fees: '', seats: 'Ask about the 5 PM batch', bring: '' } });
    expect(host.textContent).toContain('Saved as a draft. Parents see them when you publish your page.');
  });
  it('page published: "Save & publish answers" saves then publishes', async () => {
    const f = fakeClient({ page_published: true });
    await mount(<FaqEditor client={f.client} enabled />);
    await typeInto('Fees', 'Fees are shared after a short call.');
    await press('Save & publish answers');
    expect(f.calls.map(c => c.name)).toEqual(['get_my_coach_faq', 'save_coach_faq', 'publish_coach_faq']);
    expect(f.st.published).toEqual({ fees: 'Fees are shared after a short call.' });
    expect(host.textContent).toContain('Answers published with your page.');
  });
  it('a server field error (child name) shows under that answer and nothing is published', async () => {
    const f = fakeClient({ page_published: true });
    await mount(<FaqEditor client={f.client} enabled />);
    await typeInto('Seats', 'Aarav has the last seat');
    await press('Save & publish answers');
    expect(f.calls.map(c => c.name)).toEqual(['get_my_coach_faq', 'save_coach_faq']);
    const alerts = [...host.querySelectorAll('[role="alert"]')].map(a => a.textContent);
    expect(alerts).toContain(CHILD);
    expect(host.textContent).toContain('Nothing was published.');
  });
  it('the shared validator (checkPublicText, src/coachpage/index.ts) blocks a phone number before anything is sent', async () => {
    const f = fakeClient({ page_published: true });
    await mount(<FaqEditor client={f.client} enabled />);
    await typeInto('Fees', 'Call 98765 43210 for fees');
    await press('Save & publish answers');
    expect(f.calls.map(c => c.name)).toEqual(['get_my_coach_faq']);
    expect([...host.querySelectorAll('[role="alert"]')].map(a => a.textContent).join(' ')).toContain('No phone numbers');
  });
  it('shows "Not on your page yet" for an answer whose draft differs from the published one, and lists removed answers', async () => {
    const f = fakeClient({ page_published: true, drafts: { fees: 'New draft' }, published: { fees: 'Old' }, removed: [{ intent: 'seats', reason: CHILD }] });
    await mount(<FaqEditor client={f.client} enabled />);
    expect(host.textContent).toContain('Not on your page yet');
    expect(host.textContent).toContain('Removed from your page');
    expect(host.textContent).toContain(`Seats: ${CHILD}`);
  });
  it('a load failure shows an error and no form', async () => {
    await mount(<FaqEditor client={fakeClient({}, { failLoad: true }).client} enabled />);
    expect(host.querySelector('[role="alert"]')!.textContent).toContain('Could not load your answers.');
    expect(q('Fees')).toBeNull();
  });
  it('"Try the parent FAQ" hands over to the public FAQ', async () => {
    let tried = 0;
    await mount(<FaqEditor client={fakeClient().client} enabled onTryFaq={() => { tried++; }} />);
    await press('Try the parent FAQ');
    expect(tried).toBe(1);
  });
});
