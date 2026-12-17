const L=require('./lib');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q124-coach@example.test');await p.waitForTimeout(4000);
// announcement double tap
await L.goTab(p,'Today');const ta=p.getByRole('textbox',{name:/Announcement/i}).first();await ta.scrollIntoViewIfNeeded();await ta.fill('Q124 test notice: bring pencils.');
const calls=[];p.on('request',r=>{if(r.method()==='POST'&&/rpc|functions/.test(r.url()))calls.push(r.url().split('/v1/')[1])});
await p.getByRole('button',{name:'Post announcement'}).dblclick();await p.waitForTimeout(6000);
console.log('ANN calls',calls.join(','));console.log((await L.body(p)).slice(0,400));await L.shot(p,'a1','ann');
// Add a class today
await L.goTab(p,'Schedule');await p.getByRole('button',{name:'Add a class'}).click();await p.waitForTimeout(2000);console.log('ADDCLASS',(await L.body(p)).split('Jump to a date')[1].slice(0,700));await L.btns(p);await L.shot(p,'a1','addclass');
await b.close();})();
