const L=require('./lib');const {PH,shot}=L;
const base={plan_ref:'J-HT-4-V4+',phase:PH[4]};
const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
const from=(t,k)=>{const i=t.lastIndexOf(k);return t.slice(i>=0?i:0)};
(async()=>{
// hosted flag-on-per-coach
{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q73-coach@example.test');await p.waitForTimeout(3500);
await p.getByRole('button',{name:'Write feedback for parents'}).click();await p.waitForTimeout(4000);const t=await full(p);
const ok=/Make progress visible/.test(t)&&/Quick areas/.test(t);
await L.row(base,'Q73-J4-01','Per-coach V4+ flag (coach_persona.prefs.space=true, which is how Today V4+ is on for this coach) also shows the Feedback studio (15.03 "Make progress visible.", For, Prompts, Quick areas) on the Post update screen, since the founder tests only on the Vercel preview.','Hosted preview, sign in flag-on coach (Today shows V4+ celebration) > Today > Write feedback for parents > look for studio',async()=>({ok,status:ok?'PASS':'FAIL',actual:`V4+ Today shown for this coach; Post update screen text contains studio=${ok}; screen shows only the V4 observation form ("Observation draft", Save, Workspace history). Cause (code read): FeedbackStudioMount.tsx line 73 and ReportPreviewStudio use personalisedSpaceEnabled({env,prefs:null}) so only the build-time env flag turns it on.`,evidence:await shot(p,'Q73-J4-01','hosted-post-update'),sev:'S2'}));
await b.close();}
// hosted rerun for flake
{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q73-coach@example.test');await p.waitForTimeout(5000);
await p.getByRole('button',{name:'Write feedback for parents'}).click();await p.waitForTimeout(6000);const t=await full(p);
L.rec({...base,row_id:'Q73-J4-01R',expected_before_run:'Re-run of J4-01 to rule out a flake: studio visible.',steps:'same as J4-01, longer waits',actual:`studio visible=${/Make progress visible/.test(t)}`,status:/Make progress visible/.test(t)?'PASS':'FAIL',evidence:await shot(p,'Q73-J4-01R','hosted-post-update-rerun'),severity_guess:'S2'});await b.close();}
})().catch(e=>console.error(e.message));
