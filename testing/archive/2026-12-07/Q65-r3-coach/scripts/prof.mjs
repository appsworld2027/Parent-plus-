// open student profile q.child; optional q.click = button name regex to click; print text
export default async function({page,L,log,q}){
  { const b=page.getByRole('button',{name:/^Back to students/}); if(await b.count()){ await b.click(); await page.waitForTimeout(1200);} }
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1500);
  const sb=page.getByRole('button',{name:'Students',exact:true}); if(await sb.count()) await sb.click(); await page.waitForTimeout(800);
  await page.getByRole('button',{name:'View profile for '+q.get('child'),exact:true}).click(); await page.waitForTimeout(2500);
  if(q.get('click')){ await page.getByRole('button',{name:new RegExp(q.get('click'))}).first().click(); await page.waitForTimeout(1500); }
  log((await L.text(page,5000)).replace(/\n/g,' | ').slice(0,1800)); log(JSON.stringify((await L.buttons(page)).slice(0,45)));
}
