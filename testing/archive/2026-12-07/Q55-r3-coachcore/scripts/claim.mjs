import fs from 'node:fs';
const {sess}=await import('./s.mjs?'+Date.now());
export default async function(env){ const {L,log}=env; const {page}=await sess(env,'parent');
  const code=fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/Q55/code.txt','utf8').trim();
  await page.getByRole('tab',{name:'Parent Explore',exact:true}).click();
  await page.getByRole('button',{name:'Connect a coach',exact:true}).click();
  await page.getByLabel('Child receiving this feedback',{exact:true}).selectOption({label:'Ria Test'});
  await page.getByLabel('Coach invitation code',{exact:true}).fill(code);
  await page.getByRole('button',{name:'Review coach invitation',exact:true}).click(); await page.waitForTimeout(5000);
  await page.getByRole('checkbox',{name:'This is the right coach and child',exact:true}).click();
  await page.getByRole('button',{name:'Request coach approval',exact:true}).click();
  await page.getByText(/Connection request sent\./).waitFor({timeout:30000}); log('claim sent');
}
