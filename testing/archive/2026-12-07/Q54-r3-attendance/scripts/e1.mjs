export default async function({getPage,L,log}){ const page=await getPage('coach'); const R=(n,m)=>page.getByRole('radio',{name:`${n}: ${m}`,exact:true});
 const plan={'Aarav Test':'present','Dev Test':'late','Kiara Test':'absent','Meera Test':'excused','Ria Test':'present','Riya Kapoor Test':'absent'};
 for(const [n,m] of Object.entries(plan)) await R(n,m).click(); await page.waitForTimeout(600);
 await L.shot(page,'E1','01-marked-before-save'); log('before save: '+(await L.text(page,900)).split('\n').filter(l=>/marked|unsaved|Save/i.test(l)).join(' / '));
 await page.getByRole('button',{name:'Save attendance to class'}).click(); await page.waitForTimeout(4500);
 await L.shot(page,'E1','02-saved'); log('after save: '+(await L.text(page,1800)).replace(/\n+/g,' | ')); log(JSON.stringify(await L.btns(page)));
 log('checked: '+JSON.stringify(await page.locator('[role=radio][aria-checked=true]').evaluateAll(es=>es.map(e=>e.getAttribute('aria-label'))))); }
