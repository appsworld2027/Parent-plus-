// The assistant's own services, fictional. Shared by assistant.spec.ts and access.touch-focus.spec.ts.
import { expect, type Page } from '@playwright/test';
import { backend } from '../../e2e/support/backend';

export const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true }), mark = (page: Page, name: string) => page.getByRole('radio', { name, exact: true });
export const KIDS = ['Aarav', 'Mira S', 'Anantha Lakshmi Venkataraman', 'Diya'];
export type Setup = { size?: string; none?: boolean; roster?: Record<string, unknown>; marks?: Record<string, string>; token?: boolean };
export async function start(page: Page, o: Setup = {}) {
  await backend(page, { academy: false });
  await page.addInitScript(({ o, kids }) => {
    const next = window.fetch.bind(window), w = window as any, soon = (h: number) => new Date(Date.now() + h * 3600_000).toISOString(); w.__sent = []; w.__fail ??= []; w.__hold = []; w.__go = []; w.__saved = false;
    window.fetch = async (input, init) => {
      const path = new URL(String(input instanceof Request ? input.url : input), location.origin).pathname, name = path.split('/').pop()!, reply = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
      if (w.__hold.includes(name)) await new Promise<void>(r => w.__go.push(r));
      if (w.__fail.includes(name)) return reply({ message: 'Injected fixture failure' }, 500);
      if (name === 'coach_look') return reply({ size_id: `size:${o.size ?? 'M'}` });
      if (name === 'coach_profile') return reply({ gender: 'F', expertise: ['drawing'] });
      if (name === 'profiles') return reply({ display_name: 'Ananya' });
      if (name === 'assistant_my_access') return reply({ academy_id: 'a1', academy_name: 'Fictional Clay Studio', expires_at: '2027-01-15T00:00:00Z', batches: [{ id: 'b1', name: 'Beginners' }, { id: 'b2', name: 'Saturday Painting' }] });
      if (name === 'student_safety_flags') return reply(['k2']);
      if (name === 'assistant_classes') return reply(o.none ? [] : [{ id: 's1', batch_id: 'b1', batch_name: 'Beginners', starts_at: soon(1), ends_at: soon(2), room: 'Private room', status: 'scheduled', attendance_revision: 0 }, { id: 's2', batch_id: 'b2', batch_name: 'Saturday Painting', starts_at: soon(4), ends_at: soon(5), room: '', status: 'cancelled', attendance_revision: 0 }]);
      if (name === 'assistant_class_roster') return reply({ id: 's1', status: 'scheduled', revision: w.__saved ? 1 : 0, context: 'ctx', students: kids.map((n, i) => ({ id: `k${i + 1}`, name: n, mark: (w.__saved ? w.__sent[0].marks[i].status : o.marks?.[n]) ?? null })), ...o.roster });
      if (name === 'assistant_save_attendance') { w.__sent.push(JSON.parse(String(init!.body))); w.__saved = true; return reply(1); }
      return next(input, init);
    };
  }, { o, kids: KIDS });
}
export async function signIn(page: Page, before: () => Promise<unknown> = async () => undefined) {
  await page.goto('/'); await before(); await button(page, 'I already have an account').click();
  await page.getByLabel('Email', { exact: true }).fill('assistant@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password'); await button(page, 'Sign in').click();
}
export const set = (page: Page, key: '__fail' | '__hold', names: string[]) => page.evaluate(([k, n]) => { (window as any)[k as string] = n; if (k === '__hold') for (const g of (window as any).__go.splice(0)) g(); }, [key, names] as const);
export const quiet = async (page: Page) => { await page.mouse.move(0, 0); await expect(page.getByTestId('v6-toast')).toHaveCount(0, { timeout: 8000 }); };
export const list = async (page: Page) => { await expect(page.getByRole('button', { name: /^Open Beginners/ })).toBeVisible(); await quiet(page); };
export const openClass = async (page: Page) => { await list(page); await page.getByRole('button', { name: /^Open Beginners/ }).click(); await expect(page.getByText('Mark each student', { exact: true })).toBeVisible(); await page.mouse.move(0, 0); };
