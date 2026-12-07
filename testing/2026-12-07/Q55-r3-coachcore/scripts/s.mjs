// Session helper: reuses a saved Playwright storage state (kept outside the repo) so each check does not sign in again.
import fs from 'node:fs';
export const CRED='/tmp/claude-0/s/934626150196/scratchpad/r3/creds/Q55/';
export async function sess(env,role='coach',{size=[390,844],fresh=false,pre=null}={}){
  const {browser,L,typeLogin}=env; const f=CRED+`state-${role}.json`;
  const opts={viewport:{width:size[0],height:size[1]},timezoneId:'Asia/Kolkata',locale:'en-IN',permissions:['microphone']};
  if(!fresh&&fs.existsSync(f)) opts.storageState=f;
  const base={viewport:{width:size[0],height:size[1]},timezoneId:'Asia/Kolkata',locale:'en-IN',permissions:['microphone']};
  const ready=(page)=> role==='coach'?page.getByRole('tab',{name:'Students',exact:true}).waitFor({timeout:45000}):page.getByRole('tab',{name:'Parent Explore',exact:true}).waitFor({timeout:45000});
  if(!fresh&&fs.existsSync(f)){ const ctx=await browser.newContext({...base,storageState:f}); const page=await ctx.newPage(); if(pre) await pre(page,ctx);
    await page.goto(L.BASE+(role==='coach'?'/':'/parent'),{waitUntil:'networkidle'}); try{ await ready(page); return {ctx,page}; }catch{ try{ await page.reload({waitUntil:'networkidle'}); await ready(page); return {ctx,page}; }catch{ await ctx.close(); } } }
  const ctx=await browser.newContext(base); const page=await ctx.newPage();
  await typeLogin(page,role); await ready(page); await ctx.storageState({path:f}); fs.chmodSync(f,0o600); return {ctx,page};
}
export const tab=async(page,n)=>{ await page.getByRole('tab',{name:n,exact:true}).click(); await page.waitForTimeout(1500); };
