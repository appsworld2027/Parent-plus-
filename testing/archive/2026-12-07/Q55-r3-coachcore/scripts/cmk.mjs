const {sess,tab}=await import('./s.mjs?'+Date.now()); const {openClass,openMedia,pickFile,setConsent,tick,FX}=await import('./cm.mjs?'+Date.now());
export default async function(env){ const {L,log}=env; const {page}=await sess(env,'coach');
  await openClass(page); await openMedia(page);
  await setConsent(page,'Kiara Test',{photos:true,videos:false,sharing:false});
  await tick(page,['Media includes Kiara Test','Everyone pictured is selected above']);
  log('kiara photo '+await pickFile(page,'Choose consented class photo',FX+'photo.jpg'));
  log((await L.lines(page,/saved privately|Saved class media|photo ·|video ·/i)).join('|'));
  // video button state for Kiara (video not permitted)
  log('kiara video disabled='+await page.getByRole('button',{name:'Choose consented class video',exact:true}).isDisabled());
}
