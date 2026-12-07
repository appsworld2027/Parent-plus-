import fs from 'node:fs';
export default async function({getPage,L,log,cache}){
  const pp=cache['parentb390x844'].page;
  await pp.getByLabel('Your parent name',{exact:true}).waitFor({timeout:60000});
  await pp.getByLabel('Your parent name',{exact:true}).fill('Priya Q55 Test'); await pp.getByLabel('Family name',{exact:true}).fill('Q55 Test family');
  await pp.getByRole('button',{name:'Create my family workspace',exact:true}).click(); await pp.getByRole('button',{name:'Add my first child',exact:true}).waitFor({timeout:60000});
  await pp.getByRole('button',{name:'Add my first child',exact:true}).click(); await pp.getByLabel('Child name',{exact:true}).fill('Ria Test');
  await pp.getByRole('button',{name:'Save child',exact:true}).click(); await pp.getByRole('tab',{name:'Choose child Ria Test',exact:true}).waitFor({timeout:60000});
  log('parent ok'); await L.shot(pp,'setup','parent-home');
  log((await L.text(pp,1500)).replace(/\n+/g,' | ')); log(JSON.stringify(await L.btns(pp)));
}
