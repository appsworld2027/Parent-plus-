import * as H from './h5.mjs'; import fs from 'node:fs';
export default async function({parent:page,L,log,q}){ const code=fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/Q58/code2.txt','utf8').trim();
  await page.reload({waitUntil:'networkidle'}); await page.getByRole('tab',{name:/Home|Explore/}).first().waitFor({timeout:40000}); await page.waitForTimeout(3000);
  const t=await H.text(page,9000); log('parent after reject: updates from coach2 academy visible='+/Q58 Studio Two/.test(t)+' ; pinch pot visible='+/pinch pot/.test(t)+' ; Kabir visible='+/Kabir/.test(t)); await H.shot(page,'coach-w1-families-SC-016','04-parent-after-reject');
  await page.getByRole('tab',{name:'Parent Explore',exact:true}).click(); await page.getByRole('button',{name:'Connect a coach',exact:true}).click().catch(()=>{});
  await page.getByLabel('Child receiving this feedback',{exact:true}).selectOption({label:'Dev Q58 Test'}); await page.getByLabel('Coach invitation code',{exact:true}).fill(code); await page.getByRole('button',{name:'Review coach invitation',exact:true}).click(); await page.waitForTimeout(5000);
  log('reuse code: '+(await H.text(page,9000)).split('\n').filter(l=>/unavailable|invalid|could not|used|expired/i.test(l)).slice(0,3).join(' | ')); await H.shot(page,'coach-w1-families-SC-016','05-reused-code-refused'); }
