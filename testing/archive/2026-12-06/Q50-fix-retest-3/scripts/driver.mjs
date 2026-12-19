// The app keeps its session in memory only, so a saved browser state cannot sign back in. This background driver
// creates the fictional coach with a password generated in memory (never printed or written), then runs each
// test module (POST /run?file=<module.mjs>) in a fresh browser signed in as that coach. Listens on 127.0.0.1:7950.
import http from 'node:http'; import crypto from 'node:crypto'; import * as L from './lib.mjs';
const pw=process.env.Q50_PW||crypto.randomBytes(18).toString('base64');
async function signup(){
  const {browser,page}=await L.open({fresh:true});
  await page.goto(L.BASE,{waitUntil:'networkidle'});
  await page.getByText('Sign up as a Coach').click().catch(()=>page.getByRole('button',{name:'Create an account'}).click());
  await page.waitForTimeout(1500);
  await page.getByLabel('Email address',{exact:true}).fill(L.emailFor());
  await page.getByLabel('Password',{exact:true}).fill(pw);
  const conf=page.getByLabel(/Confirm password/i); if(await conf.count()) await conf.fill(pw);
  await page.getByRole('button',{name:/Create (my )?account|Sign up/i}).first().click();
  await page.getByLabel('Your name',{exact:true}).waitFor({timeout:45000});
  await page.getByLabel('Your name',{exact:true}).fill('Fictional Coach Q50');
  await page.getByLabel('Academy name',{exact:true}).fill('Fictional Clay Studio Q50 '+L.RUN);
  await page.getByRole('button',{name:'Create my workspace',exact:true}).click();
  await page.getByRole('tab',{name:'Students',exact:true}).waitFor({timeout:45000});
  await page.getByRole('tab',{name:'Students',exact:true}).click();
  await page.getByRole('button',{name:'Batches',exact:true}).click();
  await page.getByRole('button',{name:'Create a batch',exact:true}).click();
  await page.getByLabel('Batch name',{exact:true}).fill('Clay Juniors');
  await page.getByLabel('Room or location',{exact:true}).fill('Studio A');
  await page.getByLabel('Monthly fee (₹)',{exact:true}).fill('2500');
  await page.getByRole('button',{name:'Save batch',exact:true}).click();
  await page.waitForTimeout(3000);
  for (const n of ['Ria Sen','Aarav Test','Kiara Test']) {
    await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1500);
    const sb=page.getByRole('button',{name:'Students',exact:true}); if(await sb.count()) await sb.click();
    await page.getByRole('button',{name:'Add a student',exact:true}).click();
    await page.getByLabel('Student name',{exact:true}).fill(n);
    await page.getByLabel('Guardian name',{exact:true}).fill('Guardian of '+n);
    await page.getByLabel('Guardian email',{exact:true}).fill(`qa-q50-${L.RUN}-g-${n.split(' ')[0].toLowerCase()}@example.test`);
    const cb=page.getByRole('checkbox',{name:/Clay Juniors/}).first(); if(await cb.count()) await cb.click();
    await page.getByRole('button',{name:'Save student',exact:true}).click();
    await page.getByRole('button',{name:'View profile for '+n,exact:true}).waitFor({timeout:25000});
  }
  await L.shot(page,'q50-setup','roster');
  await browser.close();
}
if(process.env.SIGNUP==='1'){ await signup(); console.log('signup+setup done', L.emailFor()); }
let n=0;
http.createServer(async (req,res)=>{
  const u=new URL(req.url,'http://x'); const file=u.searchParams.get('file'); const out=[]; const log=(...a)=>out.push(a.join(' '));
  let b; try{ const o=await L.open({extraArgs:(u.searchParams.get('args')||'').split(' ').filter(Boolean)}); b=o.browser;
    await L.signIn(o.page,pw); const m=await import(file+'?v='+(++n)); await m.default({...o,L,log}); }
  catch(e){ log('ERR '+String(e.stack||e).split('\n').slice(0,3).join(' ')); }
  finally{ await b?.close().catch(()=>{}); }
  res.end(out.join('\n')+'\n');
}).listen(7950,'127.0.0.1',()=>console.log('driver listening'));
