import { expect, test, type Page } from '@playwright/test';
import { parentBackend } from './support/parentBackend';

async function seedParent(page: Page) {
  await parentBackend(page);
  await page.addInitScript(() => {
    const id=(n:number)=>`00000000-0000-0000-0000-${String(n).padStart(12,'0')}`;
    const state=window.__parentFixture;
    state.families=[{id:id(61),owner_id:id(1),parent_name:'Fictional Parent',name:'Family',timezone:'Asia/Kolkata'}];
    state.children=[{id:id(71),family_id:id(61),name:'Ria',born_on:null,color:'sun',archived_at:null}];
    state.links=[{id:id(81),academy_id:id(11),student_id:id(21),child_id:id(71),active:true,academy_name:'Fictional Academy',student_name:'Ria'}];
    (window as any).__parentAttendanceReads=[];
    const original=window.fetch.bind(window);
    window.fetch=async(input,init)=>{
      const raw=typeof input==='string'?input:input instanceof URL?input.href:input.url;
      if(new URL(raw,location.origin).pathname.endsWith('/get_parent_attendance_sessions')){
        (window as any).__parentAttendanceReads.push(raw);
        return new Response(JSON.stringify([]),{status:200,headers:{'Content-Type':'application/json'}});
      }
      return original(input,init);
    };
  });
}

async function loginParent(page: Page) {
  await page.goto('/parent');
  await expect(page.getByText('YOUR FAMILY WORKSPACE',{exact:true})).toBeVisible();
  await page.getByLabel('Email address',{exact:true}).fill('coach@example.test');
  await page.getByLabel('Password',{exact:true}).fill('FictionalPassword123');
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await expect(page.getByRole('tab',{name:'Parent Home',exact:true})).toBeVisible();
}

test('PA-PROD-01 parent attendance remains hidden in the production build', async ({ page }) => {
  test.skip(!process.env.PLAYWRIGHT_BASE_URL, 'Production-only feature flag assertion; local flag-enabled E2E covers the full feature.');
  await seedParent(page);
  await loginParent(page);
  await page.getByRole('tab',{name:'Parent Week',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Class attendance',exact:true})).toHaveCount(0);
  await expect.poll(()=>page.evaluate(()=>(window as any).__parentAttendanceReads.length)).toBe(0);
});
