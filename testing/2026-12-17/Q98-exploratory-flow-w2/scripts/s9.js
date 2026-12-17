const L=require('./lib');const {shot,body,alerts}=L;
(async()=>{const b=await L.launch();const cc=await L.ctx(b);const p=await cc.newPage();
await L.signin(p,'qa-q98-coach@example.test');await p.waitForTimeout(6000);
for(const n of ['Aarav Q98','Meera Q98']){
await p.getByRole('button',{name:'Refresh Parent requests'}).first().click();await p.waitForTimeout(3500);
const ap=p.getByRole('button',{name:new RegExp('Approve Parent connection for '+n)});
console.log(n,await ap.count());
if(await ap.count()){await ap.scrollIntoViewIfNeeded();await p.getByRole('checkbox',{name:/verified the guardian/}).first().check();await ap.click();await p.waitForTimeout(4500);}
const t=await body(p);console.log(t.match(/\d of \d families connected/));}
await b.close();})();
