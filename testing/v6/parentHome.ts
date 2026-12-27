// A signed-in parent with one child on the parent app's home. Fictional data.
import { expect, type Page } from '@playwright/test';
import { parentBackend } from '../../e2e/support/parentBackend';

export async function parentHome(page: Page, { linked = false }: { /** A coach is connected; no update has come yet. */ linked?: boolean } = {}) {
  await parentBackend(page); await page.goto('/'); await page.getByRole('button', { name: 'I already have an account', exact: true }).click(); await page.getByLabel('Email', { exact: true }).fill('parent@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password'); await page.getByRole('button', { name: 'Sign in', exact: true }).click(); await page.waitForTimeout(1500);
  await page.evaluate(linked => { const s = (window as any).__parentFixture; if (linked) s.links.push({ id: 'l1', academy_id: 'a1', student_id: 'st1', child_id: 'k1', parent_user_id: 'p', active: true, academy_name: 'Fictional Arts', student_name: 'Fictional Tara' }); s.families.push({ id: 'f1', owner_id: '00000000-0000-0000-0000-000000000001', name: 'Fictional Family', parent_name: 'Fictional Parent', timezone: 'Asia/Kolkata' }); s.children.push({ id: 'k1', family_id: 'f1', name: 'Fictional Tara', born_on: '2018-04-12', color: 'sun', archived_at: null }); sessionStorage.setItem('__fictional_parent', JSON.stringify(s)); }, linked);
  await page.goto('/parent'); await expect(page.getByRole('tab', { name: 'Parent Week' })).toBeVisible();
}
