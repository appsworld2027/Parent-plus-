export const F=['Listing title','Description','Sport','Age group','Location','Price note'];
export const BASE={'Listing title':'q59 Clay classes','Description':'q59 small fictional clay batches for children in a community hall','Sport':'q59 Pottery','Age group':'q59 3 to 7 years','Location':'q59 Sample Hall','Price note':'q59 Fictional price per month'};
export async function toListing(page){ if(await page.getByRole('button',{name:/^(Save draft|Save changes)$/}).count()) return;
  await page.getByRole('button',{name:/^Menu/}).first().click(); await page.waitForTimeout(600); await page.getByText('Listing',{exact:true}).first().click(); await page.getByLabel('Listing title',{exact:true}).waitFor({timeout:30000}); await page.waitForTimeout(800); }
export async function setAll(page,over={}){ const v={...BASE,...over}; for(const f of F){ await page.getByLabel(f,{exact:true}).fill(v[f]); } return v; }
export const saveBtn=(page)=>page.getByRole('button',{name:/^(Save draft|Save changes)$/});
export async function save(page){ await saveBtn(page).click(); await page.waitForTimeout(600); await idle(page); const t=await page.locator('body').innerText();
  const errs=[...t.matchAll(/(Enter a [a-z ]+\.?|Enter a title of 3 to 80 characters\.|Write a description of at least 20 characters\.|Enter an? [a-z ]+\.)/g)].map(m=>m[0]);
  const ok=/Draft saved\.|Changes saved\./.test(t); return {ok,errs:[...new Set(errs)],status:(t.match(/\n(Draft|Published)\n/)||[])[1]}; }
export const vals=async(page)=>{ const o={}; for(const f of F) o[f]=await page.getByLabel(f,{exact:true}).inputValue(); return o; };

export async function idle(page){ for(let i=0;i<40;i++){ if(!await page.locator('[role=button][aria-disabled=true],button[disabled]').filter({hasText:/Save|Publish|Unpublish/}).count()) break; await page.waitForTimeout(500);} await page.waitForTimeout(400); }
export async function reload(page,L2){ await page.reload({waitUntil:'domcontentloaded'}).catch(()=>{}); for(let i=0;i<4;i++){ const ok=await page.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:25000}).then(()=>true).catch(()=>false); if(ok) return i; const r=page.getByRole('button',{name:'Retry',exact:true}); if(await r.count()) await r.click(); } return -1; }
