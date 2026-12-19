import * as H from './h5.mjs'; import fs from 'node:fs';
export default async function({pages,L,log,q}){ const page=pages.parent2; const code=fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/Q58/code2.txt','utf8').trim();
  await page.getByRole('tab',{name:'Parent Explore',exact:true}).click(); await page.getByRole('button',{name:'Connect a coach',exact:true}).click();
  await page.getByLabel('Child receiving this feedback',{exact:true}).selectOption({index:1}).catch(()=>{}); await page.getByLabel('Coach invitation code',{exact:true}).fill(code); await page.getByRole('button',{name:'Review coach invitation',exact:true}).click(); await page.waitForTimeout(5000);
  log('second parent with forwarded code: '+(await H.text(page,9000)).split('\n').filter(l=>/unavailable|invalid|could not|Waiting|request sent/i.test(l)).slice(0,3).join(' | ')); await H.shot(page,'coach-w1-families-SC-016','06-second-parent-refused'); }
