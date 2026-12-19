import * as H from './hl.mjs';
export * from './hl.mjs';
export async function login(p,email){
 for(let k=0;k<3;k++){
 await p.goto(H.BASE+'/');await p.waitForTimeout(3000);
 const e=p.getByRole('textbox',{name:'Email address'});
 if(await e.isVisible().catch(()=>false)){await e.fill(email);await p.locator('input[type=password]').first().fill(H.PW);await p.getByRole('button',{name:'Sign in'}).click();}
 for(let i=0;i<25;i++){await p.waitForTimeout(1500);if(await p.getByRole('tab',{name:/Fees/}).first().isVisible().catch(()=>false)){await p.waitForTimeout(1500);return 'ok';}}
 }return 'FAILED '+(await H.body(p)).slice(0,200);}
export const tab=async(p,t)=>{await p.getByRole('tab',{name:new RegExp(t)}).first().click();await p.waitForTimeout(2500);};
export async function onboard(p,email,name,subj,academy){
 await p.goto(H.BASE+'/');await p.waitForTimeout(3000);
 if(!(await p.getByRole('button',{name:'Create my workspace'}).isVisible().catch(()=>false))){
 await p.getByRole('textbox',{name:'Email address'}).fill(email);await p.locator('input[type=password]').first().fill(H.PW);
 await p.getByRole('button',{name:'Sign in'}).click();await p.waitForTimeout(5000);
 if(!(await p.getByRole('button',{name:'Create my workspace'}).isVisible().catch(()=>false))){
  // account maybe absent: create
  await p.goto(H.BASE+'/');await p.waitForTimeout(2500);await p.getByRole('button',{name:'Create an account'}).click();await p.waitForTimeout(800);
  await p.getByRole('textbox',{name:'Email address'}).fill(email);const pw=p.locator('input[type=password]');await pw.nth(0).fill(H.PW);await pw.nth(1).fill(H.PW);
  await p.getByRole('button',{name:'Create account'}).click();await p.waitForTimeout(6000);}}
 if(!(await p.getByRole('button',{name:'Create my workspace'}).isVisible().catch(()=>false)))return 'has workspace';
 await p.getByRole('textbox',{name:'Your name'}).fill(name);await p.getByRole('radio',{name:'F'}).click().catch(()=>{});
 await p.getByRole('checkbox',{name:subj}).click();await p.waitForTimeout(600);
 if(academy)await p.getByRole('textbox',{name:'Academy name'}).fill(academy);
 await p.getByRole('button',{name:'Create my workspace'}).click();await p.waitForTimeout(7000);return 'created';}
