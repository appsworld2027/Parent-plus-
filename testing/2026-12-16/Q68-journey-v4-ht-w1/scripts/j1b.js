const L=require('./lib');const {rec,PH,shot,body}=L;
const E='qa-q68-coachsu@example.test';const base={plan_ref:'J-HT-1-V4',phase:PH[1]};
const alertText=async p=>{const a=await p.getByRole('alert').allInnerTexts().catch(()=>[]);return a.join(' / ');};
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,E);await p.waitForTimeout(2000);
let ex='Sign out (Menu > Settings and account > Sign out) returns to the sign-in screen; Today content is not shown and going Back/reload does not reopen the workspace.';
await p.getByRole('button',{name:'Menu'}).first().click();await p.waitForTimeout(1200);await p.getByRole('button',{name:'Settings and account'}).click();await p.waitForTimeout(1500);
await p.getByRole('button',{name:'Sign out',exact:true}).click();await p.waitForTimeout(3500);let t=await body(p);const s1=await shot(p,'Q68-J1-10','signedout');
await p.goBack().catch(()=>{});await p.waitForTimeout(2000);const u1=p.url();if(u1==='about:blank')await p.goto(L.BASE+'/');else await p.reload();await p.waitForTimeout(5000);let t2=await body(p);console.log('URL after back',u1);
rec({...base,row_id:'Q68-J1-10',expected_before_run:ex,steps:'Menu > Settings and account > Sign out > browser back > reload',actual:`after=${t.slice(0,100)} | afterReload=${t2.slice(0,100)}`,status:(/Sign in/.test(t)&&/Sign in/.test(t2)&&!/QA-Q68 Signup Academy/.test(t2))?'PASS':'FAIL',evidence:s1});
let a;
// J1-11 wrong password
ex='Sign-in with a wrong password shows a plain message (no raw auth error text), stays on sign-in, shows no workspace.';
w.auth.length=0;await p.getByRole('textbox',{name:'Email address'}).fill(E);await p.getByLabel('Password',{exact:true}).fill(L.PW+'wrong');await p.getByRole('button',{name:'Sign in',exact:true}).click();await p.waitForTimeout(3000);
t=await body(p);a=await alertText(p);
rec({...base,row_id:'Q68-J1-11',expected_before_run:ex,steps:'right email, wrong password > Sign in',actual:`auth=${JSON.stringify(w.auth)} alert="${a}"`,status:(/Sign in/.test(t)&&a.length>0&&!/AuthApiError|invalid_credentials/.test(t))?'PASS':'FAIL',evidence:await shot(p,'Q68-J1-11','wrongpw')});
// J1-12 sign in again
ex='Signing in again with the right password opens Today with the same academy.';
await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();await p.waitForTimeout(6000);t=await body(p);
rec({...base,row_id:'Q68-J1-12',expected_before_run:ex,steps:'enter right password > Sign in',actual:t.slice(0,140),status:/QA-Q68 Signup Academy/.test(t)?'PASS':'FAIL',evidence:await shot(p,'Q68-J1-12','signin-again')});
await b.close();
// recovery in a fresh context
const b2=await L.launch();const c2=await L.ctx(b2);const q=await c2.newPage();const w2=L.watch(q);
await q.goto(L.BASE+'/');await q.getByText('Forgot password?').click();await q.waitForTimeout(1500);t=await body(q);
ex='Forgot password opens a recovery form asking only for an email; for a registered and an unknown address the same neutral wording is shown (no account enumeration) and no raw error appears. Mail delivery to example.test is BLOCKED (cannot be verified).';
console.log('RECOVERY FORM',t.slice(0,400));await L.btns(q);
const fields=q.getByRole('textbox',{name:/Email/});
const msgs=[];for(const em of [E,'qa-q68-nobody-here@example.test']){await q.getByRole('textbox',{name:/Email/}).first().fill(em);await q.getByRole('button',{name:/send|reset|recover|link/i}).first().click();await q.waitForTimeout(3500);msgs.push((await body(q)).slice(0,300));}
rec({...base,row_id:'Q68-J1-13',expected_before_run:ex,steps:'Forgot password > submit registered email > submit unknown email',actual:`known="${msgs[0]}" unknown="${msgs[1]}" auth=${JSON.stringify(w2.auth)}`,status:(msgs[0]===msgs[1])?'PASS':'FAIL',reason_if_not_pass:'',evidence:await shot(q,'Q68-J1-13','recovery')});
rec({...base,row_id:'Q68-J1-14',expected_before_run:'Recovery e-mail arrives and the reset link sets a new password.',steps:'open mailbox',actual:'not performed: example.test mailbox does not exist; COVERAGE_V4_NOTES hole 5',status:'BLOCKED',reason_if_not_pass:'No test mailbox for @example.test addresses (no real e-mail allowed by lane rules); delivery and reset-link flow cannot be observed.'});
await b2.close();})().catch(e=>{console.error('FATAL',e.message);process.exit(1)});
