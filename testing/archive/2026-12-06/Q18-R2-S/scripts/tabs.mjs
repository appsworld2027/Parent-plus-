import {browser,page,em,uiSignIn,body,SS} from './lib.mjs';
const b=await browser(); const p=await page(b); await uiSignIn(p,em('ownerx'));
const dump=async n=>{ console.log('##### '+n); console.log((await body(p)).replace(/\n(present|late|absent|excused)/g,'').slice(0,1800)); console.log('INPUTS',await p.locator('input,textarea').evaluateAll(es=>es.map(e=>e.getAttribute('aria-label')||e.placeholder)));
 console.log('BTNS',await p.locator('[role=button],button').evaluateAll(es=>es.map(e=>(e.innerText||e.getAttribute('aria-label')||'').trim().replace(/\n/g,' ')).filter(Boolean).slice(0,60))); };
for(const t of process.argv.slice(2)){ if(t==='☰'){ await p.getByText('☰').click(); } else await p.getByRole('tab',{name:new RegExp(t)}).click(); await p.waitForTimeout(3000); await p.screenshot({path:SS+`q45-explore--${t.replace(/\W/g,'')||'menu'}.png`}); await dump(t); }
await b.close();
