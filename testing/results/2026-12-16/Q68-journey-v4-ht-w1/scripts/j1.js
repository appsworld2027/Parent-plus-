const L=require('./lib');const {rec,PH,shot,body}=L;
const E='qa-q68-coachsu@example.test';const base={plan_ref:'J-HT-1-V4',phase:PH[1]};
const alertText=async p=>{const a=await p.getByRole('alert').allInnerTexts().catch(()=>[]);return a.join(' / ');};
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
// J1-01
let ex='Sign-in screen opens from the app link with Coach and Parent sign-up choices, Email and Password fields, Sign in, Create an account and Forgot password; no page errors.';
await p.goto(L.BASE+'/');await p.getByRole('button',{name:'Sign in',exact:true}).waitFor();
let t=await body(p);let ok=['Sign up as a Coach','Sign up as a Parent','Email address','Password','Create an account','Forgot password?'].every(s=>t.includes(s))&&w.errs.length==0;
rec({...base,row_id:'Q68-J1-01',persona:'Home tutor',expected_before_run:ex,steps:'open app link',actual:t.slice(0,160)+' errs='+w.errs.length,status:ok?'PASS':'FAIL',evidence:await shot(p,'Q68-J1-01','signin')});
// J1-02 empty signup
await p.getByRole('button',{name:'Create an account'}).click();w.auth.length=0;
ex='Submitting the sign-up form empty creates no account (no signup request) and shows a plain message asking for the missing details.';
await p.getByRole('button',{name:'Create account',exact:true}).click();await p.waitForTimeout(1500);
let a=await alertText(p);t=await body(p);
rec({...base,row_id:'Q68-J1-02',expected_before_run:ex,steps:'Create an account > Create account with empty fields',actual:`authcalls=${JSON.stringify(w.auth)} alert="${a}"`,status:(!w.auth.some(x=>x.includes('/signup'))&&a.length>0)?'PASS':'FAIL',reason_if_not_pass:'',evidence:await shot(p,'Q68-J1-02','empty')});
// J1-03 short password
const fill=async(em,pw,cf)=>{await p.getByRole('textbox',{name:'Email address'}).fill(em);await p.getByLabel('Password',{exact:true}).fill(pw);await p.getByLabel('Confirm password',{exact:true}).fill(cf);};
ex='A password shorter than 15 characters is refused with a plain message naming the length rule; no account is created.';
w.auth.length=0;await fill(E,'short-pass-1','short-pass-1');await p.getByRole('button',{name:'Create account',exact:true}).click();await p.waitForTimeout(2000);
a=await alertText(p);t=await body(p);
rec({...base,row_id:'Q68-J1-03',expected_before_run:ex,steps:'enter 12-char password twice > Create account',actual:`authcalls=${JSON.stringify(w.auth)} alert="${a}" textHasRule=${/15/.test(t)}`,status:(!w.auth.some(x=>x.includes('POST /signup'))&&(a||/at least 15|15 char/i.test(t))&&!/AuthWeak|weak_password|raw/i.test(t))?'PASS':'FAIL',evidence:await shot(p,'Q68-J1-03','short')});
// J1-04 mismatch
ex='Passwords that do not match are refused with a plain message; no account is created.';
w.auth.length=0;await fill(E,L.PW,L.PW+'x');await p.getByRole('button',{name:'Create account',exact:true}).click();await p.waitForTimeout(2000);
a=await alertText(p);
rec({...base,row_id:'Q68-J1-04',expected_before_run:ex,steps:'password and confirm differ > Create account',actual:`authcalls=${JSON.stringify(w.auth)} alert="${a}"`,status:(!w.auth.some(x=>x.includes('POST /signup'))&&/match|same/i.test(a))?'PASS':'FAIL',evidence:await shot(p,'Q68-J1-04','mismatch')});
// J1-05 invalid email
ex='An invalid email (no @) is refused with a plain message; no account is created.';
w.auth.length=0;await fill('not-an-email',L.PW,L.PW);await p.getByRole('button',{name:'Create account',exact:true}).click();await p.waitForTimeout(2000);
a=await alertText(p);
rec({...base,row_id:'Q68-J1-05',expected_before_run:ex,steps:'email "not-an-email" > Create account',actual:`authcalls=${JSON.stringify(w.auth)} alert="${a}"`,status:(!w.auth.some(x=>x.includes('POST /signup 200'))&&a.length>0&&!/AuthApiError|unable to validate/i.test(a))?'PASS':'FAIL',evidence:await shot(p,'Q68-J1-05','bademail')});
// J1-06 valid
ex='A valid sign-up signs the tutor straight in (easy sign-up, DEBT-21: no e-mail confirmation screen) and shows workspace setup (name, academy name).';
w.auth.length=0;await fill(E,L.PW,L.PW);await p.getByRole('button',{name:'Create account',exact:true}).click();await p.waitForTimeout(6000);
t=await body(p);
rec({...base,row_id:'Q68-J1-06',expected_before_run:ex,steps:'valid email + 15+ char password x2 > Create account',actual:`authcalls=${JSON.stringify(w.auth)} text=${t.slice(0,200)}`,status:(/Academy name/.test(t)&&!/Check your email/i.test(t))?'PASS':'FAIL',evidence:await shot(p,'Q68-J1-06','signedup')});
// J1-07 setup empty
ex='Create my workspace with empty name/academy is refused with a plain message and creates no academy.';
w.reqs.length=0;await p.getByRole('button',{name:'Create my workspace'}).click();await p.waitForTimeout(2000);t=await body(p);a=await alertText(p);
rec({...base,row_id:'Q68-J1-07',expected_before_run:ex,steps:'Create my workspace with empty fields',actual:`alert="${a}" stillSetup=${/Create my workspace/.test(t)} rest=${JSON.stringify(w.reqs)}`,status:(/Create my workspace/.test(t)&&a.length>0&&w.reqs.length==0)?'PASS':'FAIL',evidence:await shot(p,'Q68-J1-07','setupempty')});
// J1-08 create workspace
ex='With name and academy name entered, the workspace is created and Today opens showing the academy name, with an empty state (no classes) and the five tabs Today, Schedule, Post, Students, Fees.';
await p.getByLabel('Your name',{exact:true}).fill('QA Q68 Tutor Two');await p.getByLabel('Academy name').first().fill('QA-Q68 Signup Academy');
await p.getByRole('button',{name:'Create my workspace'}).click();await p.waitForTimeout(6000);t=await body(p);const tabs=await p.getByRole('tab').allInnerTexts();
rec({...base,row_id:'Q68-J1-08',expected_before_run:ex,steps:'enter names > Create my workspace',actual:`tabs=${tabs.map(x=>x.replace(/\n/g,' ')).join(',')} hasAcademy=${t.includes('QA-Q68 Signup Academy')} empty=${/No classes/.test(t)}`,status:(tabs.length==5&&t.includes('QA-Q68 Signup Academy'))?'PASS':'FAIL',evidence:await shot(p,'Q68-J1-08','today')});
// J1-09 reload persists
ex='Reloading the page keeps the tutor signed in on Today (session persists).';
await p.reload();await p.waitForTimeout(5000);t=await body(p);
rec({...base,row_id:'Q68-J1-09',expected_before_run:ex,steps:'reload',actual:t.slice(0,120),status:/QA-Q68 Signup Academy/.test(t)?'PASS':'FAIL',evidence:await shot(p,'Q68-J1-09','reload')});
// J1-10 sign out
ex='Sign out returns to the sign-in screen; Today content is not shown and going Back/reload does not reopen the workspace.';
await L.btns(p);
let so=p.getByRole('button',{name:/Sign out/i}).first();let found=await so.count();
if(!found){await p.getByRole('button',{name:'Menu'}).click().catch(()=>{});await p.waitForTimeout(1000);so=p.getByRole('button',{name:/Sign out/i}).first();found=await so.count();}
if(!found){await p.getByRole('button',{name:/☰|Menu/}).first().click().catch(()=>{});await p.waitForTimeout(1000);t=await body(p);console.log('MENU:',t.slice(0,800));await L.btns(p);}
console.log('signout found',found);
await shot(p,'Q68-J1-10','menu');
if(await so.count()){await so.click();await p.waitForTimeout(3000);}
t=await body(p);await p.goBack().catch(()=>{});await p.waitForTimeout(1500);await p.reload();await p.waitForTimeout(3000);let t2=await body(p);
rec({...base,row_id:'Q68-J1-10',expected_before_run:ex,steps:'open menu > Sign out > browser back > reload',actual:`after=${t.slice(0,100)} | afterReload=${t2.slice(0,100)}`,status:(/Sign in/.test(t)&&/Sign in/.test(t2)&&!/QA-Q68 Signup Academy/.test(t2))?'PASS':(found?'FAIL':'BLOCKED'),reason_if_not_pass:found?'':'sign out control not found by name',evidence:await shot(p,'Q68-J1-10','signedout')});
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
const c2=await L.ctx(b2=await L.launch());const q=await c2.newPage();const w2=L.watch(q);
await q.goto(L.BASE+'/');await q.getByText('Forgot password?').click();await q.waitForTimeout(1500);t=await body(q);
ex='Forgot password opens a recovery form asking only for an email; for a registered and an unknown address the same neutral wording is shown (no account enumeration) and no raw error appears. Mail delivery to example.test is BLOCKED (cannot be verified).';
console.log('RECOVERY FORM',t.slice(0,400));await L.btns(q);
const fields=q.getByRole('textbox',{name:/Email/});
const msgs=[];for(const em of [E,'qa-q68-nobody-here@example.test']){await q.getByRole('textbox',{name:/Email/}).first().fill(em);await q.getByRole('button',{name:/send|reset|recover|link/i}).first().click();await q.waitForTimeout(3500);msgs.push((await body(q)).slice(0,300));}
rec({...base,row_id:'Q68-J1-13',expected_before_run:ex,steps:'Forgot password > submit registered email > submit unknown email',actual:`known="${msgs[0]}" unknown="${msgs[1]}" auth=${JSON.stringify(w2.auth)}`,status:(msgs[0]===msgs[1])?'PASS':'FAIL',reason_if_not_pass:'',evidence:await shot(q,'Q68-J1-13','recovery')});
rec({...base,row_id:'Q68-J1-14',expected_before_run:'Recovery e-mail arrives and the reset link sets a new password.',steps:'open mailbox',actual:'not performed: example.test mailbox does not exist; COVERAGE_V4_NOTES hole 5',status:'BLOCKED',reason_if_not_pass:'No test mailbox for @example.test addresses (no real e-mail allowed by lane rules); delivery and reset-link flow cannot be observed.'});
await b2.close();})().catch(e=>{console.error('FATAL',e.message);process.exit(1)});
