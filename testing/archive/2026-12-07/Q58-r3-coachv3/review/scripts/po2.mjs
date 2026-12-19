import * as R from './rv.mjs';
const b=await R.launch(); const [A,pa]=await R.signin(b);
await pa.getByRole('tab',{name:'Post',exact:true}).click(); await pa.waitForTimeout(2500);
await pa.getByLabel('Feedback batch',{exact:true}).selectOption({index:1}).catch(async e=>console.log('sel',String(e).slice(0,80))); await pa.waitForTimeout(1500); await pa.getByRole('button',{name:/One child/}).click().catch(()=>{}); await pa.waitForTimeout(1000); console.log((await R.text(pa,1800)).replace(/\n/g,' | ').slice(0,900)); await pa.getByText('Ria Rv Test',{exact:true}).first().click(); await pa.waitForTimeout(800); await pa.getByLabel('Observation text',{exact:true}).fill('Rv observation original text'); 
await pa.getByRole('button',{name:'Save feedback',exact:true}).click(); await pa.waitForTimeout(4000);
console.log('after save:',(await R.text(pa,15000)).split('\n').filter(l=>/Recorded|Select|Choose|needs attention|Open recorded|could not/i.test(l)).slice(0,5).join(' | '));
await R.shot(pa,'coach-v3-post-contract-Q7-012','R00-recorded');
// device B sign-in
const [B,pb]=await R.signin(b);
const open=async p=>{await p.getByRole('tab',{name:'Post',exact:true}).click();await p.waitForTimeout(2500);await p.getByRole('button',{name:'Open recorded observation'}).first().click();await p.waitForTimeout(1500);};
await pa.reload({waitUntil:'networkidle'}); await pa.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:60000});
await open(pa); await open(pb);
await pa.getByLabel(/Observation text|Edit/).first().fill('Rv edit from device A'); await pb.getByLabel(/Observation text|Edit/).first().fill('Rv edit from device B');
const sv=p=>p.getByRole('button',{name:/Save feedback changes/i}).first();
await sv(pa).click(); await pa.waitForTimeout(3500); console.log('A:',(await R.text(pa,15000)).split('\n').filter(l=>/Recorded|updated|could not|Reference|saved/i.test(l)).slice(0,3).join(' | ')); await R.shot(pa,'coach-v3-post-contract-Q7-012','R01-device-A');
await sv(pb).click().catch(e=>console.log('saveB',String(e).slice(0,100))); await pb.waitForTimeout(4000);
console.log('B:',(await R.text(pb,15000)).split('\n').filter(l=>/attention|conflict|changed|newer|another|Recorded|could not|Reference|saved/i.test(l)).slice(0,4).join(' | '),'| enabled:',await sv(pb).isEnabled().catch(()=>'?'),'| textarea:',await pb.getByLabel(/Observation text|Edit/).first().inputValue().catch(()=>'?')); await R.shot(pb,'coach-v3-post-contract-Q7-012','R02-device-B');
await b.close();
