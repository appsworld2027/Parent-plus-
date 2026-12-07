export const F=['Full name','Phone number','About you','Sports you coach','Years of experience'];
export const OK={'Full name':'Meera Test','Phone number':'9000059050','About you':'I teach fictional clay to small groups of children','Sports you coach':'Pottery','Years of experience':'5'};
export const ERR=/Enter your full name\.|Enter a phone number with 10 digits\.|Write at least 20 characters about yourself\.|Add at least one sport\.|Enter years of experience as a whole number\./g;
export async function toProfile(page){ if(await page.getByLabel('Full name',{exact:true}).count()) return; await page.getByRole('button',{name:/^Menu/}).first().click(); await page.waitForTimeout(600); await page.getByText('Profile and verification',{exact:true}).first().click(); await page.getByLabel('Full name',{exact:true}).waitFor({timeout:30000}); await page.waitForTimeout(800); }
export async function setAll(page,over={}){ const v={...OK,...over}; for(const f of F) await page.getByLabel(f,{exact:true}).fill(v[f]); return v; }
export async function save(page){ await page.getByRole('button',{name:'Save profile',exact:true}).click(); await page.waitForTimeout(600); for(let i=0;i<30;i++){ if(!await page.locator('[role=button][aria-disabled=true],button[disabled]').count()) break; await page.waitForTimeout(500);} await page.waitForTimeout(500);
  const t=await page.locator('body').innerText(); return {errs:[...new Set(t.match(ERR)||[])],saved:/Profile saved|saved\./i.test(t)}; }
export const vals=async(page)=>{ const o={}; for(const f of F) o[f]=await page.getByLabel(f,{exact:true}).inputValue(); return o; };
export const status=async(page)=>((await page.locator('body').innerText()).match(/Provider profile\n([^\n]+)/)||[])[1];
