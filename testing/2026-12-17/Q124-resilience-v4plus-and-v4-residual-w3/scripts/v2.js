const L=require('./lib');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q124-coach@example.test');await p.waitForTimeout(4000);
const home=async()=>{const bk=p.getByRole('button',{name:'Back',exact:true});if(await bk.count())await bk.first().click().catch(()=>{});await L.goTab(p,'Today');await p.waitForTimeout(1200);};
const open=async(name,tag)=>{await home();const el=p.getByText(name).first();if(!(await el.count())){console.log('##',tag,'NOT FOUND',name);return;}
 await el.scrollIntoViewIfNeeded();await el.click();await p.waitForTimeout(4000);const t=await L.body(p);console.log('##',tag,'\n',t.slice(60,1500));await L.shot(p,'v2',tag);};
await open('Explore your four-week roadmap','roadmap');
await open('A draft is ready to look at','page');
await open('Peek at your plan','plan');
await open('Teach it back','tryThis');
await open('1 batch · 1 weekly class','insights');
await open('Publish your page to unlock sharing','share');
console.log(JSON.stringify(w));await b.close();})();
