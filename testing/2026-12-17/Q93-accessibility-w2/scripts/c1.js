const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',9000);
async function cc(label){await p.evaluate(L_=>0,0);await p.evaluate(require('fs').readFileSync('/tmp/claude-0/s/934626150196/scratchpad/qa-wt/node_modules/axe-core/axe.min.js','utf8'));
return p.evaluate(async()=>{const r=await axe.run(document,{runOnly:['color-contrast']});return{v:r.violations.flatMap(v=>v.nodes.map(n=>({t:n.target.join(' ').slice(0,50),d:(n.any[0]&&n.any[0].message||'').slice(0,160)}))),inc:r.incomplete.flatMap(v=>v.nodes).length}});}
const base=await cc('base');console.log('Today base',JSON.stringify(base).slice(0,500));
for(const th of ['Peach','Lavender','Mint','Gold','Rose','Sky']){
try{await p.getByRole('button',{name:'Menu',exact:true}).click({timeout:8000});}catch(e){await p.screenshot({path:L.EV+'dbg3.png'});console.log((await L.dump(p)).text.slice(0,300));throw e}await p.waitForTimeout(500);await p.getByRole('button',{name:'Settings and account',exact:true}).click();await p.waitForTimeout(1000);
await p.getByRole('button',{name:'Your personal style',exact:true}).click();await p.getByRole('button',{name:'Theme Peach',exact:true}).waitFor({timeout:45000}).catch(async e=>{await p.screenshot({path:L.EV+'dbg4.png'});console.log((await L.dump(p)).text.slice(0,400));throw e});
await p.getByRole('button',{name:'Theme '+th,exact:true}).click();await p.waitForTimeout(1500);
const st=await cc('style');await p.screenshot({path:L.EV+'NF07-theme-'+th+'-style.png',fullPage:true});
await p.getByRole('tab',{name:'Today'}).click();await p.waitForTimeout(5000);const td=await cc('today');await p.screenshot({path:L.EV+'NF07-theme-'+th+'-today.png'});
console.log(th,'style',JSON.stringify(st).slice(0,400),'\n   today',JSON.stringify(td).slice(0,400));}
await b.close()})()
