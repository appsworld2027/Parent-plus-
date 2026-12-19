const {sess,tab}=await import('./s.mjs?'+Date.now());
export default async function(env){ const {L,log}=env; const {page}=await sess(env,'coach');
  await tab(page,'Fees'); await page.waitForTimeout(3000); await page.getByRole('button',{name:'Create monthly invoices'}).click(); await page.waitForTimeout(3000);
  await page.getByRole('button',{name:'Dec',exact:true}).click(); await page.waitForTimeout(2500);
  log((await L.lines(page,/invoices ·|already/)).join('|'));
  await page.getByRole('button',{name:'Create these invoices'}).click(); await page.waitForTimeout(2500);
  log((await L.lines(page,/Create these invoices\?|for 20/)).join('|'));
  await page.getByRole('button',{name:'Confirm fee save'}).click(); await page.waitForTimeout(7000);
  log('after: '+(await L.lines(page,/invoice|created|saved/i)).join('|').slice(0,300));
  await page.getByRole('button',{name:'Back to fees'}).click().catch(()=>{}); await page.waitForTimeout(4000);
  log((await L.text(page,3500)).split('\n').slice(4,30).join('|')); log(JSON.stringify((await L.buttons(page)).filter(x=>!/^(Today|Schedule|Post|Students|Fees|Menu|Go back)/.test(x))).slice(0,900));
}
