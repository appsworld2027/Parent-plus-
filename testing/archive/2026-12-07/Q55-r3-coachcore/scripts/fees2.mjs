const {sess,tab}=await import('./s.mjs?'+Date.now());
export default async function(env){ const {L,log}=env; const {page}=await sess(env,'coach');
  await tab(page,'Fees'); await page.waitForTimeout(2000); await page.getByRole('button',{name:'Fee plan'}).click(); await page.waitForTimeout(10000);
  await page.getByLabel('New monthly fee in rupees').fill('1500'); await page.getByLabel(/Starts on/).fill('2026-12-07'); await page.getByRole('button',{name:'Save new fee'}).click(); await page.waitForTimeout(4000);
  log('fee: '+(await L.lines(page,/Current fee|saved|fee/i)).join('|').slice(0,300));
  await tab(page,'Fees'); await page.waitForTimeout(2500); await page.getByRole('button',{name:'Create monthly invoices'}).click(); await page.waitForTimeout(6000);
  log('inv: '+(await L.text(page,3000)).split('\n').slice(4,40).join('|')); log(JSON.stringify((await L.buttons(page)).filter(x=>!/^(Today|Schedule|Post|Students|Fees|Menu|Go back)/.test(x))).slice(0,900));
}
