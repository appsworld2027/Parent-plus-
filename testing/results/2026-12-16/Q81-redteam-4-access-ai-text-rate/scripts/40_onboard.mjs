import {browser,APP,PW} from './lib.mjs';
const who=process.argv[2]; const name=process.argv[3]; const acad=process.argv[4];
const {b,p}=await browser(430,900);
await p.goto(APP,{waitUntil:'networkidle'}); await p.waitForTimeout(1200);
await p.locator('input').nth(0).fill(`qa-q81-${who}@example.test`); await p.locator('input').nth(1).fill(PW);
await p.getByText('Sign in',{exact:true}).last().click(); await p.waitForTimeout(4000);
console.log((await p.evaluate(()=>document.body.innerText)).replace(/\n/g,' / ').slice(0,500));
console.log(await p.evaluate(()=>[...document.querySelectorAll('input,button,[role=button],[role=tab]')].map(e=>(e.tagName+':'+(e.getAttribute('aria-label')||e.innerText||'')).slice(0,30)).join(' | ')));
await p.screenshot({path:`shots/onboard-${who}-1.png`});
if(name){const ins=p.locator('input'); await ins.nth(0).fill(name); await ins.nth(1).fill(acad); await p.getByText('Create my workspace').click(); await p.waitForTimeout(5000);
console.log((await p.evaluate(()=>document.body.innerText)).replace(/\n/g,' / ').slice(0,700)); await p.screenshot({path:`shots/onboard-${who}-2.png`});}
await b.close();
