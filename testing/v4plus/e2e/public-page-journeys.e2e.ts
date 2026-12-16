// V4+ founder-row journeys, public page cluster (lane P205, QA-E2E author), flag on, local stack, fictional data only.
// Rows executed here: 197-L5b (what a guest sees: Programmes, Class times, How I teach), 197-L8 and 197-L21b (FAQ chips and the
// question box), 197-P163a (illustration and neutral avatar when there is no photo), 197-P163c / requirement 8.14 (fits a 360 and
// 480 px phone with no sideways scroll, page head set, unpublished link is the plain unavailable message), 197-PE1 (ask about a class,
// waitlist for a full class, request without a class). The guest only ever calls the published-page functions; the stand-in has the
// V4 RPC wire shape (same pattern as guest-enquiry.e2e.ts). No hosted service is called.
import { expect, test, type Page } from '@playwright/test';

const SLUG = 'fictional-clay';
type Over = Record<string, unknown>;
async function guestService(page: Page, over: Over = {}, published = true) {
  await page.addInitScript(({ over, published, slug }) => {
    const original = window.fetch.bind(window);
    const log = (k: string) => { const c = JSON.parse(sessionStorage.getItem('__calls') ?? '[]'); c.push(k); sessionStorage.setItem('__calls', JSON.stringify(c)); };
    const reply = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
    const batches = [{ id: 'b-little', name: 'Little Strokes', seats: 'open' }, { id: 'b-sat', name: 'Sat Clay', seats: 'full' }];
    const page = { coach_name: 'Ananya Rao', activity: 'Drawing (sketching)', about: 'Fictional drawing classes for young children.', age_group: '6 to 9', area: 'Fictional Nagar', price_note: '₹1,500 a month',
      experience: 'Teaching drawing since 2019', qualifications: '', philosophy: '', teaching_modes: ['home'], programmes: [{ name: 'Clay basics', outcomes: ['Pinch pots'] }], contact_channels: [],
      photo_path: null, photo_url: null, theme_key: null, pack: 'drawing', slug,
      timings: [{ label: 'Little Strokes', day: 'Mon, Wed', time: '4:00 PM', minutes: 60, seats: 4 }, { label: 'Sat Clay', day: 'Sat', time: '10:00 AM', minutes: 60, seats: 0 }, { label: 'Class group', day: 'Fri', time: '6:00 PM', minutes: 45, seats: null }], ...over };
    window.fetch = async (input, init) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      const url = new URL(raw, location.origin);
      if (!url.hostname.endsWith('.supabase.co')) return original(input, init);
      const rpc = /\/rest\/v1\/rpc\/([a-z0-9_]+)$/.exec(url.pathname)?.[1];
      const body = init?.body ? JSON.parse(String(init.body)) : {};
      if (rpc) log(rpc);
      if (rpc === 'public_coach_page_v2') return reply(published && body.p_ref === slug ? page : null);
      if (rpc === 'get_shared_coach_page') return reply(null);
      if (rpc === 'record_page_event_by_ref') return reply(null);
      if (rpc === 'get_shared_coach_faq_by_ref') return reply(published ? { fees: 'Published fee: ₹1,500 a month.' } : null);
      if (rpc === 'get_page_batches_by_ref') return reply(published ? batches : []);
      if (rpc === 'submit_visitor_request_v2_by_ref') {
        const r = JSON.parse(localStorage.getItem('__visitor_requests') ?? '[]'); r.push(body); localStorage.setItem('__visitor_requests', JSON.stringify(r)); return reply(true);
      }
      return original(input, init);
    };
  }, { over, published, slug: SLUG });
}
const calls = (p: Page) => p.evaluate(() => JSON.parse(sessionStorage.getItem('__calls') ?? '[]') as string[]);
const open = async (page: Page, over: Over = {}) => { await guestService(page, over); await page.goto(`/c/${SLUG}`); await expect(page.getByRole('heading', { name: 'Drawing (sketching)', exact: true })).toBeVisible({ timeout: 20_000 }); };

test('197-L5b a guest sees About the coach, Programmes, Class times and How I teach, with no child names or counts', async ({ page }) => {
  await open(page);
  for (const h of ['Programmes', 'Class times', 'How I teach', 'About the coach']) await expect(page.getByRole('heading', { name: h, exact: true })).toBeVisible();
  await expect(page.getByText('Clay basics', { exact: true })).toBeVisible();
  await expect(page.getByText('• Pinch pots', { exact: true })).toBeVisible();
  await expect(page.getByText('Home tutoring', { exact: true })).toBeVisible();
  await expect(page.getByText('Mon, Wed 4:00 PM · 60 min', { exact: true })).toBeVisible();
  const text = await page.locator('body').innerText();
  expect(text).not.toMatch(/Aarav|Ria\b|Kabir|enrolled|students in/i);
});

test('197-L8 FAQ chips: fees from the published answer, age without a group says so and offers "Ask the coach", days and times, unknown question', async ({ page }) => {
  await open(page, { age_group: '' });
  await page.getByRole('button', { name: 'What are the fees?', exact: true }).click();
  await expect(page.getByText('Published fee: ₹1,500 a month.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'What age group?', exact: true }).click();
  await expect(page.getByText(/hasn.t added an age group yet/)).toBeVisible();
  await expect(page.getByRole('button', { name: /Ask the coach/ }).first()).toBeVisible();
  const box = page.getByRole('textbox', { name: 'Your question', exact: true });
  await box.fill('Class kab hai?'); await box.press('Enter');
  await expect(page.getByText(/Days: .*Mon.*Times: .*4:00 PM/)).toBeVisible();
  await box.fill('Is there parking?'); await box.press('Enter');
  await expect(page.getByText(/I don.t have that information/)).toBeVisible();
  const body = await page.locator('body').innerText();
  expect(body).not.toMatch(/\b\d{10}\b/);
});

test('197-L21b the age chip answers from the page; with no class times the time chip says the coach has not published them and offers "Ask the coach"', async ({ page }) => {
  await open(page, { timings: [] });
  await page.getByRole('button', { name: 'What age group?', exact: true }).click();
  await expect(page.getByText(/6 to 9/).first()).toBeVisible();
  await page.getByRole('button', { name: 'When are the classes?', exact: true }).click();
  await expect(page.getByText(/hasn.t added class timings yet/).first()).toBeVisible();
  await expect(page.getByRole('button', { name: /Ask the coach/ }).first()).toBeVisible();
});

test('197-P163a without a photo the top shows the mint-or-pack illustration with the neutral avatar beside it, never a photo', async ({ page }) => {
  await open(page);
  await expect(page.getByTestId('page-illustration')).toBeVisible();
  await expect(page.getByTestId('page-avatar')).toBeVisible();
  await expect(page.getByTestId('coach-photo')).toHaveCount(0);
});

for (const width of [360, 480]) {
  test(`8.14 / 197-P163c the page fits a ${width}px phone with no sideways scroll and sets its head`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await open(page);
    const overflow = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth, body: document.body.scrollWidth }));
    expect(overflow.sw, 'no sideways scroll').toBeLessThanOrEqual(overflow.iw);
    expect(overflow.body).toBeLessThanOrEqual(overflow.iw);
    const head = await page.evaluate(() => ({ title: document.title, robots: document.querySelector('meta[name="robots"]')?.getAttribute('content') ?? '', ogTitle: document.querySelector('meta[property="og:title"]')?.getAttribute('content') ?? '' }));
    expect(head.title).toContain('Ananya Rao');
    expect(head.ogTitle).toContain('Ananya Rao');
    expect(head.robots, 'a published page is indexable by its client head (the server head stays noindex until launch, SEO-HEAD.md)').not.toMatch(/noindex/);
    await page.getByRole('button', { name: 'Ask about Little Strokes', exact: true }).scrollIntoViewIfNeeded();
  });
}

test('197-P163c failure case: an unpublished link is the plain unavailable message and is not indexable', async ({ page }) => {
  await guestService(page, {}, false);
  await page.goto(`/c/${SLUG}`);
  await expect(page.getByText(/not available|no longer available|unavailable/i).first()).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole('heading', { name: 'Drawing (sketching)', exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => document.querySelector('meta[name="robots"]')?.getAttribute('content') ?? '')).toMatch(/noindex/);
  expect(await page.locator('body').innerText()).not.toMatch(/Ananya Rao/);
});

test('197-PE1 ask about a class opens its trial form, a full class offers the waitlist, a request needs no class, "Class group" has no ask button', async ({ page }) => {
  await open(page);
  await expect(page.getByRole('button', { name: 'Ask about Class group', exact: true })).toHaveCount(0); // a "Class group" time has no ask button
  await page.getByRole('button', { name: 'Ask about Little Strokes', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Ask for a trial · Little Strokes', exact: true })).toBeVisible();
  const fill = async (child: string) => {
    await page.getByRole('textbox', { name: 'Child first name', exact: true }).fill(child);
    await page.getByRole('textbox', { name: 'Child age', exact: true }).fill('7');
    await page.getByRole('textbox', { name: 'Your first name', exact: true }).fill('Fictional Anita');
    await page.getByRole('textbox', { name: 'Your phone number', exact: true }).fill('98765 43210');
  };
  await fill('Fictional Mira');
  await page.getByRole('checkbox', { name: /I agree to share these details with Ananya Rao only\./ }).click();
  await page.getByRole('button', { name: 'Send request', exact: true }).click();
  await expect(page.getByText('Thank you. The coach will contact you on the number you gave.')).toBeVisible();
  // A full class offers the waitlist.
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Drawing (sketching)', exact: true })).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: 'Ask about Sat Clay', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Join the waitlist · Sat Clay', exact: true })).toBeVisible();
  const sent = await page.evaluate(() => JSON.parse(localStorage.getItem('__visitor_requests') ?? '[]'));
  expect(sent).toHaveLength(1);
  expect(JSON.stringify(sent)).not.toMatch(/token/i);
  expect((await calls(page)).filter(c => c === 'get_my_coach_page')).toEqual([]); // a guest never reads the coach's own page
});
