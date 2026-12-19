const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell'});const p=await b.newPage({viewport:{width:390,height:800}});
const t=Date.now();
await p.goto('https://parent-plus-varcel-o2jl6n2bj-appsworld2027.vercel.app/',{timeout:45000}).catch(e=>console.log('goto',e.message.slice(0,100)));
await p.waitForTimeout(8000);
console.log(await p.title(), (await p.innerText('body').catch(()=>'')).slice(0,200).replace(/\n/g,' | '), Date.now()-t);
await p.screenshot({path:__dirname+'/../evidence/probe-preview.png'});await b.close()})();
