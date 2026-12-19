// coach (small) invites for Ria Test -> parent signs up, family, child, requests -> coach approves
import {launch,BASE,DIR,EMAIL,PW,signin,dump} from './lib.mjs';
const b=await launch(); const C=await (await b.newContext({viewport:{width:390,height:844}})).newPage(); const A=await (await b.newContext({viewport:{width:390,height:844}})).newPage();
const by=(p,n)=>p.getByRole('button',{name:n,exact:true}), lbl=(p,n)=>p.getByLabel(n,{exact:true});
const PE=EMAIL('parent'); let code;
try{
await signin(C,EMAIL('coach'),PW); await C.getByRole('tab',{name:'Students',exact:true}).click({timeout:40000}); await C.waitForTimeout(2500);
await by(C,'View profile for Ria Test').click(); await C.waitForTimeout(2500);
await lbl(C,'Invitation guardian email').fill(PE);
await C.getByRole('checkbox',{name:/I checked/}).first().click();
await by(C,'Create Parent invitation').click(); const cl=lbl(C,'Parent invitation code'); await cl.waitFor({timeout:20000}); code=(await cl.innerText()).trim();
await C.screenshot({path:`${DIR}/screenshots/setup-link-01-invite.png`}); console.log('code ok',code.length);
await A.goto(BASE+'/parent/signup',{waitUntil:'networkidle'}); await lbl(A,'Email address').fill(PE); await lbl(A,'Password').fill(PW); await lbl(A,'Confirm password').fill(PW); await by(A,'Create account').click();
await A.waitForTimeout(6000); await lbl(A,'Your parent name').fill('Priya Q44 Test',{timeout:25000}); await lbl(A,'Family name').fill('Q44 Test Family');
await by(A,'Create my family workspace').click(); await by(A,'Add my first child').click({timeout:25000});
await lbl(A,'Child name').fill('Ria Test'); await by(A,'Save child').click({timeout:10000}).catch(async e=>{console.log('save child click',e.message.slice(0,60)); await lbl(A,'Child name').press('Enter');});
await A.getByRole('tab',{name:'Choose child Ria Test',exact:true}).waitFor({timeout:25000}); await A.getByRole('tab',{name:'Choose child Ria Test',exact:true}).click();
await A.getByRole('tab',{name:'Parent Explore',exact:true}).click(); await by(A,'Connect a coach').click();
await lbl(A,'Child receiving this feedback').selectOption({label:'Ria Test'}); await lbl(A,'Coach invitation code').fill(code); await by(A,'Review coach invitation').click();
await A.waitForTimeout(4000); await A.getByRole('checkbox',{name:'This is the right coach and child',exact:true}).click(); await by(A,'Request coach approval').click();
await A.getByText(/Connection request sent\./).first().waitFor({timeout:25000}); await A.screenshot({path:`${DIR}/screenshots/setup-link-02-parent-requested.png`}); console.log('requested');
await C.reload({waitUntil:'networkidle'}); await C.getByRole('tab',{name:'Students',exact:true}).click({timeout:40000}); await C.waitForTimeout(2000); await by(C,'View profile for Ria Test').click();
await C.getByText('Coach student: Ria Test',{exact:true}).waitFor({timeout:25000});
await C.getByRole('checkbox',{name:'I verified the guardian and child match for Ria Test',exact:true}).click(); await by(C,'Approve Parent connection for Ria Test').click();
await C.getByText(/Connection approved/).first().waitFor({timeout:25000}); await C.screenshot({path:`${DIR}/screenshots/setup-link-03-approved.png`}); console.log('approved');
}catch(e){ console.log('ERR',e.message.slice(0,300)); await A.screenshot({path:`${DIR}/screenshots/setup-link-err-parent.png`}); await C.screenshot({path:`${DIR}/screenshots/setup-link-err-coach.png`}); await dump(A,800); }
await b.close();
