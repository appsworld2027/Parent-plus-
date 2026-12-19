import * as H from './h5.mjs';
export default async function({browser,L,log,pages,q}){ const role=q.get('r');
  const ctx=await L.newCtx(browser); const page=await ctx.newPage(); pages[role]=page; await page.goto(L.BASE,{waitUntil:'networkidle'});
  await page.getByRole('button',{name:'Create an account',exact:true}).click(); await page.waitForTimeout(800);
  await page.getByLabel('Email address',{exact:true}).fill(L.emailFor(role)); await page.getByLabel('Password',{exact:true}).fill(L.PW);
  const c=page.getByLabel(/Confirm password/i); if(await c.count()) await c.fill(L.PW);
  await page.getByRole('button',{name:/Create (my )?account|Sign up/i}).first().click(); await page.waitForTimeout(8000); log((await H.text(page,800)).replace(/\n/g,' | ')); }
