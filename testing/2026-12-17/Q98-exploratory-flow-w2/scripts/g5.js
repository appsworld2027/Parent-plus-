const L=require('./lib');const {body}=L;
(async()=>{const b=await L.launch();const cc=await L.ctx(b);const p=await cc.newPage();const st={},out=[];
p.on('request',r=>{if(r.url().includes('supabase.co/rest'))st[r.url()+r.postData()]=Date.now()});
p.on('response',async r=>{const u=r.url();if(!u.includes('supabase.co/rest'))return;const k=u+r.request().postData();let bd='';if(r.status()>=400||Date.now()-st[k]>5000){try{bd=(await r.text()).slice(0,150)}catch{}}out.push((Date.now()-st[k])+'ms '+r.status()+' '+u.split('/rest/v1/')[1].slice(0,50)+' '+bd)});
await L.signin(p,'qa-q98-coach@example.test');await p.waitForTimeout(60000);
console.log(out.filter(x=>parseInt(x)>4000||/ 4\d\d | 5\d\d /.test(x)).join('\n'));const t=await body(p);console.log(t.slice(0,700));await L.shot(p,'g5','today');await b.close();})();
