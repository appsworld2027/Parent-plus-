// coach: create a Parent invitation for Ria Test to the fictional parent email; writes the code to a scratch file (not in the repo).
import fs from 'node:fs';
const {sess}=await import('./s.mjs?'+Date.now());
export default async function(env){ const {L,log}=env; const {page}=await sess(env,'coach');
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(2000);
  const sb=page.getByRole('button',{name:'Students',exact:true}); if(await sb.count()) await sb.click();
  await page.getByRole('button',{name:'View profile for Ria Test',exact:true}).click(); await page.waitForTimeout(2500);
  await page.getByLabel('Invitation guardian email',{exact:true}).fill(L.emailFor('parent'));
  await page.getByRole('checkbox',{name:'I checked the intended guardian email',exact:true}).click();
  await page.getByRole('button',{name:'Create Parent invitation',exact:true}).click();
  const code=page.getByLabel('Parent invitation code',{exact:true}); await code.waitFor({timeout:30000});
  fs.writeFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/Q55/code.txt',(await code.innerText()).trim()); log('invite code created');
}
