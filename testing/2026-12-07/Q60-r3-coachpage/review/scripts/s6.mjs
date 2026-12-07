import * as L from './lib.mjs'; import fs from 'node:fs';
const {b,p}=await L.open(); await L.signin(p); await p.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:60000}); await p.waitForTimeout(2000);
await p.addScriptTag({content:fs.readFileSync('/home/user/Parent-plus-/node_modules/axe-core/axe.min.js','utf8')});
const r=await p.evaluate(()=>axe.run(document,{runOnly:{type:'rule',values:['label-content-name-mismatch']},rules:{'label-content-name-mismatch':{enabled:true}}}));
for(const v of r.violations) console.log(v.impact,v.id,v.nodes.length,v.nodes.slice(0,8).map(n=>n.html.slice(0,60)+' name='+(n.any[0]?.message||'').slice(0,80)).join(' ## '));
await L.shot(p,'coach-spotlight-X-013','today'); await b.close();
