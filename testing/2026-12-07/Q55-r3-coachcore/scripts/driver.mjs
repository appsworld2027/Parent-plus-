// Background driver: password generated in memory (never printed or written). SIGNUP=1 creates the fictional coach and
// sets up academy, batch Clay Juniors, students Ria Test / Aarav Test / Kiara Test. POST /run?file=<abs module>&role=coach|parent|none
// runs a module in a fresh browser signed in as that role; the module also gets signIn(page, role) for extra tabs.
import http from 'node:http'; import crypto from 'node:crypto'; import * as L from './lib.mjs';
const pw=crypto.randomBytes(18).toString('base64')+'aA1!';
async function signup(){
  const {browser,page}=await L.open();
  await page.goto(L.BASE,{waitUntil:'networkidle'});
  await page.getByRole('button',{name:'Create an account',exact:true}).click();
  await page.waitForTimeout(1000);
  await page.getByLabel('Email address',{exact:true}).fill(L.emailFor());
  await page.getByLabel('Password',{exact:true}).fill(pw);
  const conf=page.getByLabel(/Confirm password/i); if(await conf.count()) await conf.fill(pw);
  await page.getByRole('button',{name:/Create (my )?account|Sign up/i}).first().click();
  await page.getByLabel('Your name',{exact:true}).waitFor({timeout:45000});
  await L.shot(page,'q55-setup','01-onboarding');
  await browser.close();
}
const states={};
let n=0;
http.createServer(async (req,res)=>{
  const u=new URL(req.url,'http://x'); const out=[]; const log=(...a)=>out.push(a.join(' '));
  if(u.pathname==='/signup'){ try{ await signup(); log('signup ok '+L.emailFor()); }catch(e){ log('ERR '+String(e.stack||e).split('\n').slice(0,3).join(' ')); } return res.end(out.join('\n')+'\n'); }
  if(u.pathname==='/signup-parent'){ let b; try{ const o=await L.open(); b=o.browser; const page=o.page;
      await page.goto(L.BASE+'/parent',{waitUntil:'networkidle'}); await page.getByRole('button',{name:'Create an account',exact:true}).click();
      await page.getByLabel('Email address',{exact:true}).fill(L.emailFor('parent')); await page.getByLabel('Password',{exact:true}).fill(pw); await page.getByLabel('Confirm password',{exact:true}).fill(pw);
      await page.getByRole('button',{name:'Create account',exact:true}).click(); await page.getByLabel('Your parent name',{exact:true}).waitFor({timeout:60000});
      await page.getByLabel('Your parent name',{exact:true}).fill('Priya Test'); await page.getByLabel('Family name',{exact:true}).fill('Q55 Test family');
      await page.getByRole('button',{name:'Create my family workspace',exact:true}).click(); await page.getByRole('button',{name:'Add my first child',exact:true}).waitFor({timeout:60000});
      await page.getByRole('button',{name:'Add my first child',exact:true}).click(); await page.getByLabel('Child name',{exact:true}).fill('Ria Test');
      await page.getByRole('button',{name:'Save child',exact:true}).click(); await page.getByRole('tab',{name:'Choose child Ria Test',exact:true}).waitFor({timeout:60000});
      await L.shot(page,'q55-setup','parent-home'); log('parent ok '+L.emailFor('parent'));
    }catch(e){ log('ERR '+String(e.stack||e).split('\n').slice(0,3).join(' ')); } finally{ await b?.close().catch(()=>{}); } return res.end(out.join('\n')+'\n'); }
  const file=u.searchParams.get('file'); const role=u.searchParams.get('role')||'coach';
  let b; try{ const xa=(u.searchParams.get('args')||'').split(',').filter(Boolean); const o=await L.open({size:(u.searchParams.get('size')||'390x844').split('x').map(Number),extraArgs:xa,state:role!=='none'?states[role]:undefined}); b=o.browser;
    if(role!=='none'){ if(states[role]){ await o.page.goto(L.BASE+(role==='coach'?'/':'/parent'),{waitUntil:'networkidle'}); if(role==='coach') await L.waitToday(o.page); else await o.page.getByRole('tab',{name:'Parent Explore',exact:true}).waitFor({timeout:60000}); } else { await L.signIn(o.page,pw,role); states[role]=await o.ctx.storageState(); } }
    const m=await import(file+'?v='+(++n)); await m.default({...o,L,log,q:u.searchParams,signIn:(p,r='coach')=>L.signIn(p,pw,r),typeLogin:async(p,r='coach')=>{ await p.goto(L.BASE+(r==='coach'?'/':'/parent'),{waitUntil:'networkidle'}); await p.getByLabel('Email address',{exact:true}).fill(L.emailFor(r)); await p.getByLabel('Password',{exact:true}).fill(pw); await p.getByRole('button',{name:'Sign in',exact:true}).click(); }}); }
  catch(e){ log('ERR '+String(e.stack||e).split('\n').slice(0,4).join(' ')); }
  finally{ await b?.close().catch(()=>{}); }
  res.end(out.join('\n')+'\n');
}).listen(7955,'127.0.0.1',()=>console.log('driver listening'));
