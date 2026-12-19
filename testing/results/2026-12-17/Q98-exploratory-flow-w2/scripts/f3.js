const L=require('./lib');const {shot,body}=L;
(async()=>{const b=await L.launch();const cc=await L.ctx(b);const p=await cc.newPage();const st={};const out=[];
p.on('request',r=>{if(r.url().includes('supabase.co/rest'))st[r.url()+r.postData()]=Date.now()});
p.on('requestfinished',r=>{const k=r.url()+r.postData();if(st[k])out.push((Date.now()-st[k])+'ms '+r.url().split('/rest/v1/')[1].slice(0,45))});
p.on('requestfailed',r=>out.push('FAILED '+r.url().split('/rest/v1/')[1]?.slice(0,45)+' '+r.failure()?.errorText));
const t0=Date.now();await L.signin(p,'qa-q98-coach@example.test');await p.waitForTimeout(40000);
console.log(out.sort((a,b)=>parseInt(b)-parseInt(a)).slice(0,12).join('\n'));const t=await body(p);console.log(/could not load/.test(t),t.match(/.{0,40}could not.{0,60}/g));await b.close();})();
