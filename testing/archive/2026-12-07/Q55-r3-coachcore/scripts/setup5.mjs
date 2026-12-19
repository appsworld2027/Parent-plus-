import {goStudents} from './h.mjs';
import fs from 'node:fs';
export default async function({getPage,L,log,cache,q}){
  const pp=await getPage('parentb'); const page=await getPage('coachb');
  for(const kid of (q.get('kids')||'Aarav Test').split(',')){
    await goStudents(page);
    await page.getByRole('button',{name:'View profile for '+kid,exact:true}).click(); await page.waitForTimeout(2500);
    await page.getByLabel('Invitation guardian email',{exact:true}).fill(L.emailFor('parentb'));
    await page.getByRole('checkbox',{name:'I checked the intended guardian email',exact:true}).click();
    await page.getByRole('button',{name:'Create Parent invitation',exact:true}).click();
    const code=page.getByLabel('Parent invitation code',{exact:true}); await code.waitFor({timeout:30000});
    const c=(await code.innerText()).trim(); fs.writeFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/Q55/code-'+kid.split(' ')[0],c,{mode:0o600}); log('invite created '+kid);
    await pp.getByRole('tab',{name:'Parent Explore',exact:true}).click();
    await pp.getByRole('button',{name:'Connect a coach',exact:true}).click();
    await pp.getByLabel('Child receiving this feedback',{exact:true}).selectOption({label:kid});
    await pp.getByLabel('Coach invitation code',{exact:true}).fill(c);
    await pp.getByRole('button',{name:'Review coach invitation',exact:true}).click(); await pp.waitForTimeout(5000);
    await pp.getByRole('checkbox',{name:'This is the right coach and child',exact:true}).click();
    await pp.getByRole('button',{name:'Request coach approval',exact:true}).click();
    await pp.getByText(/Connection request sent\./).waitFor({timeout:30000}); log('claim sent '+kid);
    await goStudents(page);
    await page.getByRole('button',{name:'View profile for '+kid,exact:true}).click(); await page.waitForTimeout(3000);
    await page.getByRole('checkbox',{name:'I verified the guardian and child match for '+kid,exact:true}).click();
    await page.getByRole('button',{name:'Approve Parent connection for '+kid,exact:true}).click();
    await page.getByText('Connection approved. Previously shared feedback is now available to this parent.',{exact:true}).waitFor({timeout:30000}); log('approved '+kid);
  }
}
