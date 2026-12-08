const {sess,tab}=await import('./s.mjs?'+Date.now()); const FX='/tmp/claude-0/s/934626150196/scratchpad/r3/Q55-fx/';
export default async function(env){ const {L,log,q}=env; const {page}=await sess(env,'coach'); const f=q.get('f'); const id=q.get('id');
  await tab(page,'Students'); await page.getByRole('button',{name:'View profile for Ria Test',exact:true}).click(); await page.waitForTimeout(3500);
  const btn=page.getByRole('button',{name:/Add photo|Replace photo/}).first(); const [fc]=await Promise.all([page.waitForEvent('filechooser',{timeout:8000}),btn.click()]); await fc.setFiles(FX+f);
  await page.getByText(/Photo saved|needs attention|Choose a/).first().waitFor({timeout:40000}).catch(()=>{}); await page.waitForTimeout(1500);
  log(f+' => '+(await L.lines(page,/Photo saved|Choose a|needs attention|could not|unavailable|Saving photo/i)).join('|').slice(0,250));
  await page.getByText('Student photo').first().scrollIntoViewIfNeeded(); await L.shot(page,id,'01-'+f);
}
