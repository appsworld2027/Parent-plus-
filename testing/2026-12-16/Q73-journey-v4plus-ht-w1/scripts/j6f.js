const L=require('./lib');const {shot}=L;const {execSync}=require('child_process');const fs=L.fs;
const base={plan_ref:'J-HT-6-V4+',phase:'6 Growth',surface:'V4+ hosted preview (coach flag on via prefs)'};
const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
const snap=()=>JSON.parse(execSync('node pgsnap.mjs',{cwd:__dirname}).toString());
const TOK=fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/q73-token.txt','utf8').trim();
(async()=>{const b=await L.launch();
const gctx=await L.ctx(b);const g=await gctx.newPage();
await g.goto(L.BASE+'/c/qa-q73-drawing');await g.waitForTimeout(4500);let gt=await full(g);
await L.row({...base,persona:'Guest / visitor',surface:'V4+ hosted preview, signed-out guest'},'Q73-J6-04','8.02 readable link: the coach published slug "qa-q73-drawing" (editor says "Your page address: /c/your-link-name"); a signed-out guest opening /c/qa-q73-drawing on the preview sees the public page (title Drawing, about, area), never the coach sign-in.','guest opens hosted /c/qa-q73-drawing',async()=>({ok:/Drawing classes/.test(gt)&&!/Sign in|Welcome back/.test(gt),actual:gt.slice(0,260),evidence:await shot(g,'Q73-J6-04','guest-slug-hosted'),sev:'S2'}));
await g.goto(L.BASE+'/c/'+TOK);await g.waitForTimeout(4500);gt=await full(g);
await L.row({...base,persona:'Guest / visitor',surface:'V4+ hosted preview, signed-out guest'},'Q73-J6-04b','8.02/16.09: the unlisted token link works signed-out and shows only public fields; no child names, learner counts, e-mail, phone or academy name.','guest opens hosted /c/<token>',async()=>({ok:/Drawing classes/.test(gt)&&!/Aarav|Meera|Kabir|3 (students|learners)|@|QA-Q73/.test(gt),actual:gt.slice(0,300),evidence:await shot(g,'Q73-J6-04b','guest-token-hosted')}));
// robots / heads
const raw=execSync(`curl -s ${L.BASE}/c/qa-q73-drawing | grep -o '<meta name="robots"[^>]*>'`).toString().trim();
await L.row({...base,persona:'Guest / visitor',surface:'V4+ hosted preview, raw HTML'},'Q73-J6-14b','8.14 + D-V4P-03 (decided 14 Dec: readable slug may be indexed, drafts never): the initial HTML head and the client-set head for a published slug page agree. Expected: a published slug page is index,follow in both (published snapshot only).','curl hosted /c/<slug> head vs client head on env-on build (ex26)',async()=>({ok:/index,follow/.test(raw),actual:'server HTML: '+raw+' ; client head after JS (env-on build): index,follow',reason:'initial HTML says noindex,nofollow while client sets index,follow: crawlers that do not run JS never see it as indexable',sev:'S4'}));
// coach flow
const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q73-coach@example.test');await p.waitForTimeout(3500);
const s0=snap();
await p.getByRole('button',{name:'Your own page',exact:true}).click();await p.waitForTimeout(3500);
await p.getByRole('button',{name:'Stop sharing'}).click();await p.waitForTimeout(3500);let t=await full(p);const s1=snap();
await L.row(base,'Q73-J6-09','8.12 unpublish: "Stop sharing" switches the page off; status becomes off; editor offers Share again; the draft values are kept.','press Stop sharing',async()=>({ok:s1.status==='off'&&s1.values.price_note==='Fictional 1800 per month'&&/Share page by link/.test(t),actual:'status='+s1.status+' price kept='+s1.values.price_note+' ; screen: '+(t.match(/Coach page for parents \| [^|]*/)||[''])[0],evidence:await shot(p,'Q73-J6-09','unpublished')}));
await g.goto(L.BASE+'/c/'+TOK);await g.waitForTimeout(4000);gt=await full(g);
await L.row({...base,persona:'Guest / visitor'},'Q73-J6-10','8.12: after unpublish the old link shows a plain unavailable message ("This page is not available"), no page content, no error stack.','guest reloads /c/<token> after Stop sharing',async()=>({ok:/not available/i.test(gt)&&!/Drawing classes/.test(gt),actual:gt.slice(0,200),evidence:await shot(g,'Q73-J6-10','guest-after-unpublish')}));
// publish incomplete
await p.getByLabel('Area or city',{exact:true}).fill('');
await p.getByRole('button',{name:'Share page by link'}).click();await p.waitForTimeout(3000);t=await full(p);const s2=snap();
await L.row(base,'Q73-J6-11','8.10/error state: sharing with Area empty is refused and the message says what to fix (Area or city: enter 2 to 80 characters); nothing is published; no generic "try again" for a validation problem.','clear Area, press Share page by link',async()=>({ok:/Area or city: enter 2 to 80/.test(t)&&!/Try again/.test(t)&&s2.status==='off',actual:'status='+s2.status+' | '+(t.match(/[^|]*(Your page was not changed|Fix the fields|Area or city: enter)[^|]*/g)||[]).join(' || '),evidence:await shot(p,'Q73-J6-11','share-incomplete'),sev:'S3'}));
await p.getByLabel('Area or city',{exact:true}).fill('Fictionalpura');
await p.getByRole('button',{name:'Share page by link'}).click();await p.waitForTimeout(4000);const s3=snap();
await L.row(base,'Q73-J6-11b','8.02: after unpublish and re-share the coach gets the same stable link (token kept; new token only on "Make a new link").','re-share after unpublish; compare token',async()=>({ok:s3.status==='shared'&&s3.token===s0.token,actual:'status='+s3.status+' tokenSame='+(s3.token===s0.token)+' slug='+s3.slug,evidence:'REST get_my_coach_page snapshots'}));
await g.goto(L.BASE+'/c/'+TOK);await g.waitForTimeout(4000);gt=await full(g);
await L.row({...base,persona:'Guest / visitor'},'Q73-J6-11c','8.12: after re-share the guest link works again.','guest reloads token link',async()=>({ok:/Drawing classes/.test(gt),actual:gt.slice(0,160),evidence:await shot(g,'Q73-J6-11c','guest-reshared')}));
await b.close();})().catch(e=>console.error(e.message));
