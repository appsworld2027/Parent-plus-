import fs from 'node:fs';
export default async function({L,log,fresh,pw,cache}){ const o=await fresh('parent',[390,844],{signin:false}); const page=o.page; cache['parent390x844']=o;
 await page.goto(L.BASE+'/parent',{waitUntil:'networkidle'}); await page.getByRole('button',{name:'Create an account',exact:true}).click(); await page.waitForTimeout(800);
 await page.getByLabel('Email address',{exact:true}).fill(L.emailFor('parent')); await page.getByLabel('Password',{exact:true}).fill(pw('parent')); await page.getByLabel('Confirm password',{exact:true}).fill(pw('parent'));
 await page.getByRole('button',{name:'Create account',exact:true}).click(); await page.getByLabel('Your parent name',{exact:true}).waitFor({timeout:60000});
 await page.getByLabel('Your parent name',{exact:true}).fill('Priya Test'); await page.getByLabel('Family name',{exact:true}).fill('Q54 Test family');
 await page.getByRole('button',{name:'Create my family workspace',exact:true}).click(); await page.getByRole('button',{name:'Add my first child',exact:true}).waitFor({timeout:60000});
 await page.getByRole('button',{name:'Add my first child',exact:true}).click(); await page.getByLabel('Child name',{exact:true}).fill('Ria Test');
 await page.getByRole('button',{name:'Save child',exact:true}).click(); await page.getByRole('tab',{name:'Choose child Ria Test',exact:true}).waitFor({timeout:60000});
 const code=fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/Q54/code.txt','utf8').trim();
 await page.getByRole('tab',{name:'Parent Explore',exact:true}).click(); await page.getByRole('button',{name:'Connect a coach',exact:true}).click();
 await page.getByLabel('Child receiving this feedback',{exact:true}).selectOption({label:'Ria Test'}); await page.getByLabel('Coach invitation code',{exact:true}).fill(code);
 await page.getByRole('button',{name:'Review coach invitation',exact:true}).click(); await page.waitForTimeout(5000);
 await page.getByRole('checkbox',{name:'This is the right coach and child',exact:true}).click(); await page.getByRole('button',{name:'Request coach approval',exact:true}).click();
 await page.getByText(/Connection request sent\./).waitFor({timeout:30000}); log('claim sent'); await L.shot(page,'setup','parent-claim'); }
