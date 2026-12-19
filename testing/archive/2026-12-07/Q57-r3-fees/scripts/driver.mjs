// Background driver: password generated in memory (never printed or written). SIGNUP=1 creates the fictional coach and
// sets up academy, batch Clay Juniors, students Ria Test / Aarav Test / Kiara Test. POST /run?file=<abs module>&role=coach|parent|none
// runs a module in a fresh browser signed in as that role; the module also gets signIn(page, role) for extra tabs.
import http from 'node:http'; import crypto from 'node:crypto'; import * as L from './lib.mjs';
import fs from 'node:fs'; const PWF='/tmp/claude-0/s/934626150196/scratchpad/r3/creds/Q57/pw'; let pw; if(fs.existsSync(PWF)) pw=fs.readFileSync(PWF,'utf8'); else { pw=crypto.randomBytes(18).toString('base64')+'aA1!'; fs.writeFileSync(PWF,pw,{mode:0o600}); }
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
  await L.shot(page,'q57-setup','01-onboarding');
  await browser.close();
}
const sessions={};
let n=0;
http.createServer(async (req,res)=>{
  const u=new URL(req.url,'http://x'); const out=[]; const log=(...a)=>out.push(a.join(' '));
  if(u.pathname==='/signup'){ try{ await signup(); log('signup ok '+L.emailFor()); }catch(e){ log('ERR '+String(e.stack||e).split('\n').slice(0,3).join(' ')); } return res.end(out.join('\n')+'\n'); }
  if(u.pathname==='/signup-parent'){ let b; try{ const o=await L.open(); b=o.browser; const page=o.page;
      await page.goto(L.BASE+'/parent',{waitUntil:'networkidle'}); await page.getByRole('button',{name:'Create an account',exact:true}).click();
      await page.getByLabel('Email address',{exact:true}).fill(L.emailFor('parent')); await page.getByLabel('Password',{exact:true}).fill(pw); await page.getByLabel('Confirm password',{exact:true}).fill(pw);
      await page.getByRole('button',{name:'Create account',exact:true}).click(); await page.getByLabel('Your parent name',{exact:true}).waitFor({timeout:60000});
      await page.getByLabel('Your parent name',{exact:true}).fill('Priya Test'); await page.getByLabel('Family name',{exact:true}).fill('Q57 Test family');
      await page.getByRole('button',{name:'Create my family workspace',exact:true}).click(); await page.getByRole('button',{name:'Add my first child',exact:true}).waitFor({timeout:60000});
      await page.getByRole('button',{name:'Add my first child',exact:true}).click(); await page.getByLabel('Child name',{exact:true}).fill('Ria Test');
      await page.getByRole('button',{name:'Save child',exact:true}).click(); await page.getByRole('tab',{name:'Choose child Ria Test',exact:true}).waitFor({timeout:60000});
      await L.shot(page,'q57-setup','parent-home'); log('parent ok '+L.emailFor('parent'));
    }catch(e){ log('ERR '+String(e.stack||e).split('\n').slice(0,3).join(' ')); } finally{ await b?.close().catch(()=>{}); } return res.end(out.join('\n')+'\n'); }
  const file=u.searchParams.get('file'); const role=u.searchParams.get('role')||'coach';
  let b; try{ const L=await import('./lib.mjs?v='+(++n)); const o=await L.open({ctxOpts:u.searchParams.get('tz')?{timezoneId:u.searchParams.get('tz')}:{},size:(u.searchParams.get('size')||'390x844').split('x').map(Number)}); b=o.browser;
    if(role!=='none') await L.signIn(o.page,pw,role);
    const m=await import(file+'?v='+(++n)); await m.default({...o,L,log,q:u.searchParams,signIn:(p,r='coach')=>L.signIn(p,pw,r),typeLogin:async(p,r='coach')=>{ await p.goto(L.BASE+(r==='coach'?'/':'/parent'),{waitUntil:'networkidle'}); await p.getByLabel('Email address',{exact:true}).fill(L.emailFor(r)); await p.getByLabel('Password',{exact:true}).fill(pw); await p.getByRole('button',{name:'Sign in',exact:true}).click(); }}); }
  catch(e){ log('ERR '+String(e.stack||e).split('\n').slice(0,4).join(' ')); }
  finally{ await b?.close().catch(()=>{}); }
  res.end(out.join('\n')+'\n');
}).listen(+process.env.PORT||7957,'127.0.0.1',()=>console.log('driver listening'));
