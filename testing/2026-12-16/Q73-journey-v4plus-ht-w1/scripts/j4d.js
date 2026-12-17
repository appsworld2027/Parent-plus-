const L=require('./lib');const {shot}=L;
const base={plan_ref:'J-HT-4-V4+',phase:L.PH[4]};
const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
const settle=async p=>{for(let i=0;i<20;i++){const t=await full(p);if(!/Finding your next class/.test(t)&&t.length>500)return t;await p.waitForTimeout(1500);}return await full(p);};
async function parentHome(B){const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await p.goto(B+'/parent');await p.waitForTimeout(2500);await p.getByRole('textbox',{name:'Email address'}).fill('qa-q73-parenta@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();await p.waitForTimeout(8000);return {b,p,t:await full(p)};}
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q73-coach@example.test');await settle(p);
await p.getByRole('button',{name:/A month of .* awaits$/}).first().click();await p.waitForTimeout(3000);
await p.getByRole('button',{name:/Open plan for/}).click();await p.waitForTimeout(3000);
await p.getByRole('button',{name:'Use this plan'}).click();await p.waitForTimeout(3500);let t=await full(p);
L.rec({...base,row_id:'Q73-J4-18',persona:'Home tutor',surface:'V4+ hosted preview (coach flag on via prefs)',expected_before_run:'14.02-14.05/12.x: "Use this plan" approves the session plan for Thursday and says so (plan approved / saved); nothing is sent to parents by this action.',steps:'Today > roadmap > Open plan > Use this plan',actual:t.slice(t.indexOf('☰')+2,t.indexOf('☰')+700),status:/(approved|saved|Using this plan|Plan ready|plan is)/i.test(t)?'PASS':'FAIL',evidence:await shot(p,'Q73-J4-18','plan-approved')});
await b.close();
// parent on local (env on) and hosted (env off)
for(const [name,B] of [['local env-on','http://localhost:8099'],['hosted env-off',L.BASE]]){
 const r=await parentHome(B);const has=/This month we explore|Discover shapes and lines/.test(r.t);
 L.rec({...base,row_id:'Q73-J4-17'+(name.startsWith('local')?'':'b'),persona:'Parent (connected)',surface:name==='local env-on'?'V4+ local build of target code (env flag on) + parentplus-dev':'V4+ hosted preview (env flag off)',expected_before_run:'13.10: after the coach approves the roadmap ("What parents will see (in the app)"), a connected parent sees a programme summary card with the approved themes, in the app only; no other children named.'+(name==='local env-on'?'':' (hosted preview has no build-time V4+ env flag, so this is expected only if the programme card follows the coach flag.)'),steps:'Parent A signs in at /parent on '+name+'; read Home',actual:(has?'summary visible: ':'summary NOT visible: ')+r.t.slice(0,500),status:has?'PASS':'FAIL',reason_if_not_pass:has?'':'ProgrammeSummaryCard reads only the build-time env flag (src/parent/ProgrammeSummaryCard.tsx line 12); not shown without it',evidence:await shot(r.p,'Q73-J4-17'+(name.startsWith('local')?'':'b'),'parent-home'),severity_guess:has?'':'S3'});
 await r.b.close();}
})().catch(e=>console.error(e.message));
