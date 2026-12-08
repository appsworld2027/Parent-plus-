import fs from 'node:fs';
export default async function({S,L,log,mk,pw}){
  // parent signup
  const {page:pp}=await mk('parent'); S.parent.page=pp;
  await pp.goto(L.BASE+'/parent',{waitUntil:'networkidle'}); await pp.getByRole('button',{name:'Create an account',exact:true}).click();
  await pp.getByLabel('Email address',{exact:true}).fill(L.emailFor('parent')); await pp.getByLabel('Password',{exact:true}).fill(pw); await pp.getByLabel('Confirm password',{exact:true}).fill(pw);
  await pp.getByRole('button',{name:'Create account',exact:true}).click(); await pp.getByLabel('Your parent name',{exact:true}).waitFor({timeout:60000});
  await pp.getByLabel('Your parent name',{exact:true}).fill('Priya Q53R Test'); await pp.getByLabel('Family name',{exact:true}).fill('Q53R Test family');
  await pp.getByRole('button',{name:'Create my family workspace',exact:true}).click(); await pp.getByRole('button',{name:'Add my first child',exact:true}).waitFor({timeout:60000});
  await pp.getByRole('button',{name:'Add my first child',exact:true}).click(); await pp.getByLabel('Child name',{exact:true}).fill('Ria Test');
  await pp.getByRole('button',{name:'Save child',exact:true}).click(); await pp.getByRole('tab',{name:'Choose child Ria Test',exact:true}).waitFor({timeout:60000});
  log('parent ok');
  const page=S.coach.page;
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(2000);
  const sb=page.getByRole('button',{name:'Students',exact:true}); if(await sb.count()) await sb.click();
  await page.getByRole('button',{name:'View profile for Ria Test',exact:true}).click(); await page.waitForTimeout(2500);
  await page.getByLabel('Invitation guardian email',{exact:true}).fill(L.emailFor('parent'));
  await page.getByRole('checkbox',{name:'I checked the intended guardian email',exact:true}).click();
  await page.getByRole('button',{name:'Create Parent invitation',exact:true}).click();
  const code=page.getByLabel('Parent invitation code',{exact:true}); await code.waitFor({timeout:30000});
  const c=(await code.innerText()).trim(); fs.writeFileSync(L.CRED+'code',c,{mode:0o600}); log('invite created');
  await pp.getByRole('tab',{name:'Parent Explore',exact:true}).click();
  await pp.getByRole('button',{name:'Connect a coach',exact:true}).click();
  await pp.getByLabel('Child receiving this feedback',{exact:true}).selectOption({label:'Ria Test'});
  await pp.getByLabel('Coach invitation code',{exact:true}).fill(c);
  await pp.getByRole('button',{name:'Review coach invitation',exact:true}).click(); await pp.waitForTimeout(5000);
  await pp.getByRole('checkbox',{name:'This is the right coach and child',exact:true}).click();
  await pp.getByRole('button',{name:'Request coach approval',exact:true}).click();
  await pp.getByText(/Connection request sent\./).waitFor({timeout:30000}); log('claim sent');
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(2000);
  if(await sb.count()) await sb.click();
  await page.getByRole('button',{name:'View profile for Ria Test',exact:true}).click(); await page.waitForTimeout(3000);
  await page.getByRole('checkbox',{name:'I verified the guardian and child match for Ria Test',exact:true}).click();
  await page.getByRole('button',{name:'Approve Parent connection for Ria Test',exact:true}).click();
  await page.getByText('Connection approved. Previously shared feedback is now available to this parent.',{exact:true}).waitFor({timeout:30000}); log('approved');
}
