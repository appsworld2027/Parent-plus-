const L=require('./lib');
async function add(p,n,age){await p.getByRole('button',{name:/Add a student/}).first().click();await p.waitForTimeout(900);await p.getByLabel('Student name').fill(n);if(age)await p.getByLabel(/^Age/).fill(age);await p.getByText('Sat 10am').last().click();await p.getByRole('button',{name:'Save student',exact:true}).click();await p.waitForTimeout(4500);}
(async()=>{const b=await L.launch();
const A=await L.sess(b,'qa-q124-coach@example.test');const B=await L.sess(b,'qa-q124-coach@example.test');
await L.goTab(A.p,'Students');await L.goTab(B.p,'Students');
await add(A.p,'DevA Kid Q124','9');console.log('A header:',(await L.body(A.p)).slice(60,200));
await add(B.p,'DevB Kid Q124','11');console.log('B header (stale B, after own add):',(await L.body(B.p)).slice(60,300));await L.shot(B.p,'e9','B-after');
await B.p.getByRole('button',{name:'Refresh roster'}).click().catch(()=>{});await B.p.waitForTimeout(3000);console.log('B after refresh:',(await L.body(B.p)).slice(60,420));
// special characters
await add(A.p,"D'Souza-O\u2019Neil \u00c5ngstr\u00f6m \u0939\u093f\u0928\u094d\u0926\u0940 \ud83d\ude00 <b>x</b> Q124",'5');console.log('SPECIAL:',(await L.body(A.p)).slice(0,500));await L.shot(A.p,'e9','special');
await add(A.p,'L'.repeat(150)+' Q124','');console.log('LONG:',(await L.body(A.p)).slice(0,300));await L.shot(A.p,'e9','long');
await b.close();})();
