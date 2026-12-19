const L=require('./lib');
(async()=>{const b=await L.launch();let c=await L.ctx(b);let p=await c.newPage();
const bodies=[];const cons=[];
p.on('console',m=>cons.push(m.type()+': '+m.text().slice(0,200)));
p.on('response',async r=>{try{const u=r.url();if(/\.(js|html|json)(\?|$)/.test(u)||u==L.BASE+'/'){bodies.push([u,await r.text()]);}}catch(e){}});
await p.goto(L.BASE+'/');await p.waitForTimeout(8000);
const pats={jwt:/eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}/g,sbsecret:/sb_secret_[A-Za-z0-9_-]+/g,service_role:/service_role/g,phone:/(?<![\d.])(?:\+91[\s-]?)?[6-9]\d{9}(?![\d.])/g,aws:/AKIA[0-9A-Z]{16}/g,privkey:/-----BEGIN [A-Z ]*PRIVATE KEY/g,pubkey:/sb_publishable_[A-Za-z0-9_-]+/g,vapid:/B[A-Za-z0-9_-]{86}/g,gh:/gh[pousr]_[A-Za-z0-9]{30,}/g};
const out={};let tot=0;
for(const [u,t] of bodies){tot+=t.length;for(const [k,re] of Object.entries(pats)){const m=t.match(re);if(m){out[k]=out[k]||[];out[k].push(u.split('/').pop().slice(0,40)+':'+m.length+':'+[...new Set(m)].slice(0,3).map(x=>x.slice(0,18)+'…').join(','))}}}
console.log('files',bodies.length,'bytes',tot);console.log(JSON.stringify(out,null,1));console.log('console',cons.slice(0,10));
// storage after load
console.log('ls keys',await p.evaluate(()=>Object.keys(localStorage)));
await b.close();})();
