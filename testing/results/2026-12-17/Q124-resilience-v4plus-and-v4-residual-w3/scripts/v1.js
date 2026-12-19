const L=require('./lib');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q124-coach@example.test');await p.waitForTimeout(4000);
const open=async(name,tag)=>{await L.goTab(p,'Today');await p.waitForTimeout(1500);const el=p.getByText(name).first();if(!(await el.count())){console.log('##',tag,'NOT FOUND',name);return;}
 await el.click();await p.waitForTimeout(3500);console.log('##',tag,'\n',(await L.body(p)).slice(60,1800));await L.btns(p);await L.shot(p,'v1',tag);};
await open('Make it yours','makeityours');
await open('A month of progress awaits','roadmap');
await open('Your own page','page');
await open('Peek at your plan','plan');
await open('Question jar','tryThis');
await open('A little look at your coaching world','insights');
await open('Made for you to share','share');
console.log(JSON.stringify(w));await b.close();})();
