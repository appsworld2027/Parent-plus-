const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q95-coach@example.test',4000);
await p.getByRole('tab',{name:'Students'}).click();await p.waitForTimeout(3000);
console.log((await L.txt(p,1800)).replace(/\n/g,' | '));await L.shot(p,'students-390',true);
const si=p.getByLabel('Search students');
for(const q of ['आरव','जोसे','jose','josé','José','சுபா','zoe','Zoë','🎨','łukasz','lukasz','ओब्रायन','<b>','रामचंद्रन']){await si.fill(q);await p.getByRole('button',{name:'Search',exact:true}).click().catch(()=>{});await p.waitForTimeout(900);const t=await p.evaluate(()=>document.body.innerText);const names=['आरव','சுபா','José Müller','Zoë','रामचंद्रन','Anna-Łukasz',"O'Brien"].filter(n=>t.includes(n));console.log('SEARCH',JSON.stringify(q),'->',names.join(',')||'none', /No students|No match/i.test(t)?'(empty-msg)':'');}
await b.close()})()
