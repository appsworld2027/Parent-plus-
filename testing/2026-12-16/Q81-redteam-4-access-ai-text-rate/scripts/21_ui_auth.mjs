import {browser,APP,PW,row} from './lib.mjs'; import fs from 'fs';
const ev='evidence/21_ui_auth.log'; const log=(...a)=>{fs.appendFileSync(ev,a.join(' ')+'\n')};
const tag=Date.now().toString(36);
async function signupUI(email,pw,shot){
  const {b,p}=await browser(); await p.goto(APP,{waitUntil:'networkidle'}); await p.waitForTimeout(1200);
  await p.getByText('Create an account').first().click(); await p.waitForTimeout(500);
  await p.locator('input').nth(0).fill(email); await p.locator('input').nth(1).fill(pw); await p.locator('input').nth(2).fill(pw);
  const t0=Date.now(); await p.getByText('Create account',{exact:true}).last().click(); await p.waitForTimeout(3500);
  const txt=await p.evaluate(()=>document.body.innerText); await p.screenshot({path:shot}); const ms=Date.now()-t0; await b.close(); return {txt:txt.replace(/\n/g,' / ').slice(0,420),ms};
}
async function recoverUI(email,shot){
  const {b,p}=await browser(); await p.goto(APP,{waitUntil:'networkidle'}); await p.waitForTimeout(1200);
  await p.getByText('Forgot password?').first().click(); await p.waitForTimeout(500);
  await p.locator('input').nth(0).fill(email);
  const btn=p.locator('text=/Send|Reset|Recover|link/i').last(); 
  const labels=await p.evaluate(()=>[...document.querySelectorAll('button,[role=button]')].map(e=>e.innerText));
  log('recover buttons',labels.join('|'));
  await p.getByText(/^(Send|Reset|Email me|Send recovery|Send reset)/i).first().click().catch(async()=>{await p.keyboard.press('Enter')});
  await p.waitForTimeout(3500); const txt=await p.evaluate(()=>document.body.innerText); await p.screenshot({path:shot}); await b.close(); return txt.replace(/\n/g,' / ').slice(0,420);
}
const a=await signupUI(`qa-q81-ui-new-${tag}@example.test`,PW,'shots/ADV26-signup-new.png'); log('signup NEW:',a.txt);
const e=await signupUI('qa-q81-parentb@example.test',PW,'shots/ADV26-signup-existing.png'); log('signup EXISTING:',e.txt);
const r1=await recoverUI(`qa-q81-nobody-${tag}@example.test`,'shots/ADV26-recover-unknown.png'); log('recover UNKNOWN:',r1);
const r2=await recoverUI('qa-q81-parentb@example.test','shots/ADV26-recover-existing.png'); log('recover EXISTING:',r2);
const norm=s=>s.replace(/Development preview.*$/,'');
const se=norm(a.txt)===norm(e.txt), re=norm(r1)===norm(r2);
row({row_id:'Q81-ADV26-3',plan_ref:'ADV-26',persona:'anon',phase:'sign-up UI',surface:'Auth UI sign-up',expected_before_run:'Neutral M7 wording for a new e-mail and an existing e-mail; no connection-error blame, no "already registered".',steps:'UI Create account with new e-mail then existing qa-q81-parentb (same valid 15+ char password)',actual:`NEW: ${a.txt.slice(0,200)} || EXISTING: ${e.txt.slice(0,200)} || same=${se}`,status:se?'PASS':'FAIL',reason_if_not_pass:se?'':'screens differ',evidence:'evidence/21_ui_auth.log; shots/ADV26-signup-new.png; shots/ADV26-signup-existing.png',severity_guess:se?'':'S3'});
row({row_id:'Q81-ADV26-4',plan_ref:'ADV-26',persona:'anon',phase:'recovery UI',surface:'Auth UI forgot password',expected_before_run:'Same neutral M12 message for an unknown and a known e-mail; no network-error blame.',steps:'UI Forgot password with unknown then existing qa-q81-parentb',actual:`UNKNOWN: ${r1.slice(0,200)} || EXISTING: ${r2.slice(0,200)} || same=${re}`,status:re?'PASS':'FAIL',reason_if_not_pass:re?'':'screens differ',evidence:'evidence/21_ui_auth.log; shots/ADV26-recover-unknown.png; shots/ADV26-recover-existing.png',severity_guess:re?'':'S3'});
