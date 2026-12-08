export const F={activity:'Activity',about:'About your classes',age:'Age group',area:'Area or city',price:'Price note'};
export const BASE={activity:'q60 Pottery',about:'q60 weekend clay classes for young kids',age:'3 to 7 years',area:'Koramangala',price:'Fictional 1500 per month'};
export async function openCP(page,L){ await page.getByRole('tab',{name:'Today',exact:true}).click().catch(()=>{}); await page.waitForTimeout(500); await L.menu(page,'My Class Page'); await page.getByLabel('Activity',{exact:true}).waitFor({timeout:30000}); await page.waitForTimeout(1500); }
export async function fill(page,v){ for(const [k,l] of Object.entries(F)) await page.getByLabel(l,{exact:true}).fill(v[k]); }
export async function lines(page){ return (await page.locator('body').innerText()).split('\n').map(x=>x.trim()).filter(Boolean); }
export async function save(page){ const b=page.getByRole('button',{name:/^(Save draft|Save changes)$/}); await b.click(); await page.waitForTimeout(1800); }
