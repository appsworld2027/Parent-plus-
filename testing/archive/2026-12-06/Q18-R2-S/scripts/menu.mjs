import {browser,page,em,uiSignIn,body,SS} from './lib.mjs';
const b=await browser(); const p=await page(b); await uiSignIn(p,em('ownerx'));
for(const t of process.argv.slice(2)){ await p.getByText('☰').click(); await p.waitForTimeout(1200); await p.getByText(t,{exact:true}).first().click(); await p.waitForTimeout(3500);
 await p.screenshot({path:SS+`q45-explore--menu-${t.replace(/\W/g,'')}.png`,fullPage:true});
 console.log('##### '+t); console.log((await body(p)).split('Thoughtful teaching')[0].split('· Owner')[1]?.slice(0,1500));
 console.log('INPUTS',await p.locator('input,textarea').evaluateAll(es=>es.map(e=>e.getAttribute('aria-label')||e.placeholder)));
 console.log('BTNS',await p.locator('[role=button],button').evaluateAll(es=>es.map(e=>(e.innerText||e.getAttribute('aria-label')||'').trim().replace(/\n/g,' ').slice(0,50)).filter(Boolean).slice(3,50)));
 await p.getByRole('tab',{name:/Today/}).click(); await p.waitForTimeout(1000); }
await b.close();
