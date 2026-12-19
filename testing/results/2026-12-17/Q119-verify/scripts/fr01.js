const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell'});
for(const w of [390,360]){const p=await b.newPage({viewport:{width:w,height:844}});
await p.goto('https://parent-plus-varcel-o2jl6n2bj-appsworld2027.vercel.app/',{timeout:60000});await p.waitForTimeout(6000);
const r=await p.evaluate(()=>[...document.querySelectorAll('button,a,input,[role=tab],[role=button]')].map(e=>{const b=e.getBoundingClientRect();return [(e.innerText||e.getAttribute('aria-label')||e.type||'').slice(0,30),Math.round(b.width),Math.round(b.height)]}).filter(x=>x[2]>0));
console.log(w,JSON.stringify(r));
await p.screenshot({path:`../evidence/FR-01-${w}.png`});await p.close()}
await b.close()})();
