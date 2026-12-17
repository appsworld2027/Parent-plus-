const {chromium}=require('/tmp/claude-0/s/934626150196/scratchpad/qa-wt/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
for(const [w,slug] of [[390,'brightmaths-rs-1216'],[360,'qa-p198-clay'],[1280,'brightmaths-rs-1216']]){
const p=await b.newPage({viewport:{width:w,height:800}});const t0=Date.now();
await p.goto('https://parent-plus-varcel-o2jl6n2bj-appsworld2027.vercel.app/c/'+slug,{timeout:60000});
let txt='';for(let i=0;i<40;i++){await p.waitForTimeout(1000);txt=await p.innerText('body');if(!/Loading/i.test(txt))break;}
console.log(w,slug,Date.now()-t0,'ms',txt.replace(/\n/g,' | ').slice(0,350));
const sw=await p.evaluate(()=>document.documentElement.scrollWidth);console.log('scrollW',sw);
await p.screenshot({path:`evidence/Q117-6308-${w}-${slug}.png`});await p.close();}
await b.close()})();
