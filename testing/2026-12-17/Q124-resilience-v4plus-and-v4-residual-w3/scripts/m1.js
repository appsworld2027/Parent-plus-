const L=require('./lib');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q124-coach@example.test');await p.waitForTimeout(4000);
for(const it of ['Families','Workshops','My Teaching Path','Child cards','My Class Page','My Week','Packs, terms, camps','Quick start','Reports','Messages and announcements','Updates','Trials','Staff and roles','Support and safety','Settings and account']){
 try{await p.getByRole('button',{name:'Menu'}).first().click();await p.waitForTimeout(900);await p.getByRole('button',{name:it,exact:true}).click();const t0=Date.now();await p.waitForTimeout(3500);
 const t=await L.body(p);console.log('##',it,'|',t.slice(60,520).replace(/Thoughtful teaching.*/,''));await L.shot(p,'m1',it.replace(/\W+/g,'_'));
 const bk=p.getByRole('button',{name:/^Go back$|^Back$/}).first();if(await bk.count())await bk.click().catch(()=>{});await p.waitForTimeout(600);
 if(!(await p.getByRole('tab',{name:/Today/}).count())){await p.goto(L.BASE+'/');}
 }catch(e){console.log('##',it,'ERR',e.message.split('\n')[0]);}}
await b.close();})();
