// Browser tests for the parent side of docs/product/teaching-path/ACCEPTANCE.md (TP-22, TP-36). Database refusal rules are in tests/teaching-path-candidate.test.ts. All data fictional.
import { expect, test, type Page } from '@playwright/test';
import { parentBackend } from './support/parentBackend';

async function loginParent(page:Page){await page.goto('/parent');await expect(page.getByText('Welcome to Parent Plus',{exact:true})).toBeVisible();await page.getByLabel('Email address',{exact:true}).fill('coach@example.test');await page.getByLabel('Password',{exact:true}).fill('FictionalParentPassword123');await page.getByRole('button',{name:'Sign in',exact:true}).click();await expect(page.getByLabel('Your parent name',{exact:true})).toBeVisible();}
async function family(page:Page){await page.getByLabel('Your parent name',{exact:true}).fill('Fictional Parent');await page.getByLabel('Family name',{exact:true}).fill('Fictional Family');await page.getByRole('button',{name:'Create my family workspace',exact:true}).click();await page.getByRole('button',{name:'Add my first child',exact:true}).click();await page.getByLabel('Child name',{exact:true}).fill('Fictional Family Ria');await page.getByLabel('Birth date (optional)',{exact:true}).fill('2018-04-12');await page.getByRole('button',{name:'Save child',exact:true}).click();await expect(page.getByRole('tab',{name:'Choose child Fictional Family Ria',exact:true})).toBeVisible();}

test('TP-22 the parent sees the coach\'s shared teaching path, framed as a guide and not a deadline', async ({ page }) => {
  await page.addInitScript(() => { (window as any).__teachingPaths = [{ batch_id: 'b1', batch_name: 'Fictional Pottery Batch', version: 2, approved_at: 'x', stages: [{ name: 'Shaping with a plan', when: 'Often months 3-6', acts: ['Pinch pots'], signs: ['Says what they want to make'] }] }]; });
  await parentBackend(page); await loginParent(page); await family(page);
  await expect(page.getByText('How your coach teaches', { exact: true })).toBeVisible();
  await expect(page.getByText('1. Shaping with a plan', { exact: true })).toBeVisible();
  await expect(page.getByText('A guide to how classes grow over time, not a deadline for your child.')).toBeVisible();
});
test('TP-20 with nothing shared the parent sees no teaching path area', async ({ page }) => {
  await parentBackend(page); await loginParent(page); await family(page);
  await page.waitForTimeout(1000);
  await expect(page.getByText('How your coach teaches', { exact: true })).toHaveCount(0);
});
