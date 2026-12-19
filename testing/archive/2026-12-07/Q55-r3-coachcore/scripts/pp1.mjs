const {sess,tab}=await import('./s.mjs?'+Date.now()); const FX='/tmp/claude-0/s/934626150196/scratchpad/r3/Q55-fx/';
export default async function(env){ const {L,log}=env; const {page}=await sess(env,'coach');
  await tab(page,'Students'); await page.getByRole('button',{name:'View profile for Ria Test',exact:true}).click(); await page.waitForTimeout(3000);
  const msg=async()=>(await L.lines(page,/Photo saved|Photo removed|Choose a|needs attention|could not|unavailable|Saving photo/i)).join('|').slice(0,200);
  const pick=async(f)=>{ const btn=page.getByRole('button',{name:/Add photo|Replace photo|Change photo|Saving photo/}).first(); const [fc]=await Promise.all([page.waitForEvent('filechooser',{timeout:8000}).catch(()=>null),btn.click()]); if(!fc) return 'no-chooser'; await fc.setFiles(f); await page.waitForTimeout(5000); return 'ok'; };
  for(const [name,f] of [['gif',FX+'photo.gif'],['zero',FX+'zero.jpg'],['png5mb+1',FX+'photo5mb_plus1.png'],['png5mb',FX+'photo5mb.png'],['jpg',FX+'photo.jpg']]){
    log(name+': '+await pick(f)+' => '+await msg()); await page.getByText('Student photo').first().scrollIntoViewIfNeeded(); await L.shot(page,'core-profile-photos-up-'+name,'01');
  }
  log('buttons: '+JSON.stringify((await L.buttons(page)).filter(x=>/photo/i.test(x))));
}
