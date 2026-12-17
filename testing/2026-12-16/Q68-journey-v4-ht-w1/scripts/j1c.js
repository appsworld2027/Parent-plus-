const L=require('./lib');const {rec,PH,shot,body}=L;const base={plan_ref:'J-HT-1-V4',phase:PH[1]};
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
const ex='Signing up again with an already-registered email gives a plain message (no raw error text, no stack/ids beyond a support reference) and does NOT open that existing account.';
await p.goto(L.BASE+'/');await p.getByRole('button',{name:'Create an account'}).click();
await p.getByRole('textbox',{name:'Email address'}).fill('qa-q68-coachsu@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByLabel('Confirm password',{exact:true}).fill(L.PW);
await p.getByRole('button',{name:'Create account',exact:true}).click();await p.waitForTimeout(5000);const t=await body(p);const a=(await p.getByRole('alert').allInnerTexts()).join(' / ');
rec({...base,row_id:'Q68-J1-15',expected_before_run:ex,steps:'Create an account with registered email + right password',actual:`auth=${JSON.stringify(w.auth)} alert="${a}" opened=${/QA-Q68 Signup Academy/.test(t)} text=${t.slice(0,160)}`,status:(!/AuthApiError|already registered/i.test(t)&&!/QA-Q68 Signup Academy/.test(t)&&a.length>0)?'PASS':'FAIL',evidence:await shot(p,'Q68-J1-15','duplicate')});
await b.close();})();
