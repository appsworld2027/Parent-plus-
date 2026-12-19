export default async function({page,L,log}){
  await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(9000);
  await page.getByRole('button',{name:/Open attendance for Clay Juniors at 16:0/}).click(); await page.waitForTimeout(4000);
  await page.getByRole('button',{name:'Topic: New skill'}).click().catch(()=>{});
  for(const n of ['Ria Test: Joined in','Ria Test: Helped a friend','Aarav Test: Focused well']) await page.getByRole('button',{name:n,exact:true}).click().catch(e=>log('miss '+n));
  await page.waitForTimeout(800); log(JSON.stringify((await L.buttons(page)).filter(x=>/save|review|approve|share|send|feedback|draft/i.test(x))));
  const t=await L.text(page,4000); const i=t.indexOf('Write feedback'); log(t.slice(i,i+900).replace(/\n/g,' | '));
  await page.getByRole('button',{name:'Save notes',exact:true}).click(); await page.waitForTimeout(5000); log('SAVED: '+(await L.text(page,800)).replace(/\n/g,' | ').slice(0,300));
}
