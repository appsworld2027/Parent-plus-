import * as L from './lib.mjs'; import * as V from './voice.mjs';
const id='coach-w1-voice-feedback-V4-S-25';
const {browser,page}=await L.open();
const ev=[]; const T=V.trace(page,ev);
await L.signIn(page);
await V.openSpeakFor(page,'Clay Seniors');
await page.getByRole('button',{name:'Start recording'}).click(); const t0=Date.now();
await page.waitForTimeout(176000); console.log('at ~176s:', (await L.text(page,800)).match(/Recording[^\n]*/)?.[0]); await L.shot(page,id,'01-at-176s');
await page.waitForTimeout(3000); console.log('at ~179s:', (await L.text(page,800)).match(/Recording[^\n]*/)?.[0]); await L.shot(page,id,'02-at-179s');
await page.waitForTimeout(4000); ev.push(T()+' ~183s elapsed'); console.log('at ~183s:', (await L.text(page,1200)).match(/Speak feedback[\s\S]*?Type instead/)?.[0]); await L.shot(page,id,'03-at-183s');
await V.waitIdle(page); await page.waitForTimeout(1500); await L.shot(page,id,'04-after-cap');
console.log('AFTER', (await L.text(page,2500)).match(/Speak feedback[\s\S]*?(Discard all|Type instead)/)?.[0]);
console.log(ev.filter(e=>/create_voice_note|voice-draft|storage|elapsed/.test(e)).map(e=>e.slice(0,260)).join('\n'));
// discard to clean up
await page.getByText('Discard all',{exact:true}).click().catch(()=>{}); await page.waitForTimeout(3000); await L.shot(page,id,'05-discarded'); console.log('DISCARD', (await L.text(page,800)).match(/Speak feedback[\s\S]{0,300}/)?.[0]);
await browser.close();
