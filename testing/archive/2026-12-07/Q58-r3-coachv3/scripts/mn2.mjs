import * as H from './h5.mjs';
export default async function({coach:page,L,log,q}){
  const F=n=>page.getByLabel(n,{exact:true}); const save=page.getByRole('button',{name:'Save profile',exact:true});
  const msgs=async()=> (await H.text(page,9000)).split('\n').filter(l=>/Enter|Write at|Add at least|whole number|saved|could not|Reference|characters/i.test(l)&&!/^Phone number$/.test(l)).slice(0,6).join(' | ');
  const id='coach-v3-menu-toast-Q7-001';
  for(const n of ['Full name','Phone number','About you','Sports you coach','Years of experience']) await F(n).fill('');
  await save.click(); await page.waitForTimeout(1500); log('all empty: '+await msgs()); await H.shot(page,id,'01-all-empty');
  await F('Full name').fill('Q58 Coach Test'); await F('Phone number').fill('+91 90000 58011'); await F('About you').fill('Short'); await F('Sports you coach').fill('Pottery'); await F('Years of experience').fill('abc'); await save.click(); await page.waitForTimeout(1500); log('letters in years + short bio: '+await msgs()); await H.shot(page,id,'02-invalid-values');
  const id2='coach-v3-menu-toast-Q7-002';
  await F('Years of experience').fill('-1'); await F('About you').fill('x'.repeat(19)); await save.click(); await page.waitForTimeout(1200); log('years -1, bio 19: '+await msgs());
  await F('Years of experience').fill('61'); await F('About you').fill('x'.repeat(20)); await save.click(); await page.waitForTimeout(1200); log('years 61, bio 20: '+await msgs()); await H.shot(page,id2,'01-years-61');
  await F('Years of experience').fill('60'); await save.click(); await page.waitForTimeout(3000); log('years 60, bio 20 (limits): '+await msgs()); await H.shotAt(page,id2,'02-limits-accepted','Provider profile');
  await F('Years of experience').fill('0'); await save.click(); await page.waitForTimeout(2500); log('years 0: '+await msgs());
  await F('About you').fill('b'.repeat(5000)); log('bio typed 5000 -> field '+(await F('About you').inputValue()).length); await save.click(); await page.waitForTimeout(3000); log('bio 5000: '+await msgs()); 
  await F('About you').fill('z'.repeat(20000)); log('bio typed 20000 -> field '+(await F('About you').inputValue()).length); await save.click(); await page.waitForTimeout(3500); log('bio 20000: '+await msgs()); await H.shot(page,id2,'03-bio-20000');
  await F('About you').fill('A potter who teaches children clay play.'); await F('Full name').fill('N'.repeat(300)); log('name 300 -> field '+(await F('Full name').inputValue()).length); await save.click(); await page.waitForTimeout(3000); log('name 300: '+await msgs()); await H.shot(page,id2,'04-name-300'); await F('Full name').fill('Q58 Coach Test'); 
  // offline
  await page.route(/supabase\.co\/(rest|rpc)\//,r=>r.request().method()==='POST'||r.request().method()==='PATCH'?r.abort('internetdisconnected'):r.continue()); await save.click(); await page.waitForTimeout(3500); log('offline: '+await msgs()+' | name kept='+await F('Full name').inputValue()); await H.shot(page,'coach-v3-menu-toast-Q7-005','01-offline-profile-save'); await page.unroute(/supabase\.co\/(rest|rpc)\//);
  await save.click(); await page.waitForTimeout(3500); log('retry: '+await msgs()); await H.shot(page,'coach-v3-menu-toast-Q7-005','02-retry-saved');
  // recovery
  await F('About you').fill('Typed but unsaved bio text here ok'); await page.reload({waitUntil:'networkidle'}); for(let i=0;i<3;i++){ if(await page.getByRole('tab',{name:'Today',exact:true}).count()) break; await page.getByRole('button',{name:'Retry',exact:true}).click({timeout:2000}).catch(()=>{}); await page.waitForTimeout(5000); }
  await H.menuItem(page,'Profile and verification'); log('after reload bio="'+(await F('About you').inputValue()).slice(0,50)+'"'); await H.shot(page,'coach-v3-menu-toast-Q7-011','01-after-reload-profile');
}
