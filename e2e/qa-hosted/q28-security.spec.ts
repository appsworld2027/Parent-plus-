// Q28 lane S (security and role isolation), read-only checks against the preview and the public Supabase API.
// No sign-in, no writes. Known defects are pinned with test.fail and their QA-DEF id.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const cfg = JSON.parse(readFileSync(join(__dirname, '../../config/public-client.json'), 'utf8')) as { supabaseUrl: string; supabasePublishableKey: string };

const KEY = cfg.supabasePublishableKey;
const REST = `${cfg.supabaseUrl}/rest/v1`;
const anon = { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' };

test('Q28-SEC-01 signed-out client cannot read academy, student or family tables', async ({ request }) => {
  for (const t of ['academies', 'students', 'student_contacts', 'student_safety_notes', 'observations', 'parent_families', 'family_children', 'fee_invoices']) {
    const r = await request.get(`${REST}/${t}?select=*&limit=1`, { headers: anon });
    const body = await r.text();
    expect(r.status() >= 400 || body === '[]', `${t}: ${r.status()} ${body.slice(0, 80)}`).toBeTruthy();
  }
});

test('Q28-SEC-02 signed-out client cannot call coach functions', async ({ request }) => {
  const z = '00000000-0000-0000-0000-000000000000';
  for (const [fn, args] of [['list_staff', { target_academy: z }], ['get_coach_families', { target_academy: z }], ['import_roster_scan', { target_academy: z, target_batch: z, import_request: z, reviewed_students: [] }], ['grant_staff_role', { target_academy: z, email_in: 'x@example.test', role_in: 'admin', batches_in: [] }]] as const) {
    const r = await request.post(`${REST}/rpc/${fn}`, { headers: anon, data: args });
    expect(r.status(), fn).toBeGreaterThanOrEqual(400);
  }
});

test('Q28-SEC-03 public coach page read answers the same null for unknown and injected tokens', async ({ request }) => {
  for (const p_token of ['0'.repeat(32), "' or 1=1 --"]) {
    const r = await request.post(`${REST}/rpc/get_shared_coach_page`, { headers: anon, data: { p_token } });
    expect(await r.text()).toBe('null');
  }
});

test('Q28-SEC-04 shipped JS bundle carries no secret keys', async ({ request, baseURL }) => {
  const html = await (await request.get(baseURL ?? '/')).text();
  const src = html.match(/src="(\/_expo\/static\/js\/web\/[^"]+\.js)"/)?.[1];
  expect(src).toBeTruthy();
  const js = await (await request.get(src!)).text();
  expect(js).not.toMatch(/sb_secret_[A-Za-z0-9_-]{10,}|"service_role"|eyJhbGciOi[A-Za-z0-9._-]{40,}|gsk_[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}|glpat-|PRIVATE KEY/);
});

test.fail('Q28-SEC-05 QA-DEF-2803 preview sends anti-framing and referrer headers', async ({ request, baseURL }) => {
  const h = (await request.get(baseURL ?? '/')).headers();
  expect(h['x-frame-options'] ?? h['content-security-policy'] ?? '').toMatch(/deny|sameorigin|frame-ancestors/i);
  expect(h['referrer-policy']).toBeTruthy();
});
