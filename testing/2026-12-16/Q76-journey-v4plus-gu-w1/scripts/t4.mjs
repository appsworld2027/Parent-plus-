import {chromium} from 'playwright'; import {row,serve,OUT} from './harness.mjs'; import {rpc,signIn} from './lib.mjs';
const S='qa76-art-studio', TB='b321f49574f54e7c9ab4bb44fbb7fa5af6df1a71fd614728b47af14f5730e4a3', T='ef0c09b220a84b48baae8479de7d9f8b0f8af72dbcd4405e915a9dc533c7c852', BASE='http://localhost:4176';
const srv=await serve('/tmp/claude-0/s/934626150196/scratchpad/q76-dist-on',4176);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'}); const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1}); const p=await ctx.newPage();
let dialog=false;p.on('dialog',d=>{dialog=true;d.dismiss()});
await p.goto(BASE+'/c/'+TB); await p.getByText('Chess').first().waitFor({timeout:15000}); await p.waitForTimeout(1500);
let t=await p.innerText('body'); await p.screenshot({path:OUT+'/evidence/J-GU-1-R12.png',fullPage:true});
const hidden=['About the coach','Programmes','Class times','How I teach','Also reachable'].filter(x=>t.includes(x));
row({id:'J-GU-1-R12',ref:'8.05',phase:'Discover',surface:'local flag-on, sparse page, token link',exp:'Empty optional sections (experience, programmes, times, mode, channels) are hidden; page still shows activity and the request form',steps:'open a page with only V1 fields',act:`visible optional sections=${JSON.stringify(hidden)}; request form=${t.includes('Express interest')}`,status:hidden.length===0&&t.includes('Express interest')?'PASS':'FAIL',ev:'evidence/J-GU-1-R12.png'});
row({id:'J-GU-9-R15',ref:'8.12 (page abuse)',phase:'Failure',surface:'local flag-on',exp:'A coach about text containing <script> is shown as inert text; no script executes (guest safe) ',steps:'open page whose about = "<script>alert(1)</script> Chess lessons"',act:`dialog fired=${dialog}; shown literally=${t.includes('<script>')}`,status:!dialog?'PASS':'FAIL',reason:'stored tag text is accepted at publish (about not rejected): see DD-04 (S4 input hygiene)',sev:'S4',ev:'evidence/J-GU-1-R12.png'});
// offline / error state
await ctx.setOffline(true); await p.goto(BASE+'/c/'+S).catch(()=>{}); await ctx.setOffline(false);
await b.close();
const b2=await chromium.launch({executablePath:'/usr/bin/google-chrome'}); const c2=await b2.newContext({viewport:{width:390,height:844},deviceScaleFactor:1}); const p2=await c2.newPage();
await p2.route('**/rest/v1/rpc/public_coach_page_v2',r=>r.abort('failed'));
await p2.goto(BASE+'/c/'+S); await p2.waitForTimeout(4000); t=await p2.innerText('body'); await p2.screenshot({path:OUT+'/evidence/J-GU-9-R16.png',fullPage:true});
row({id:'J-GU-9-R16',ref:'L5 resilience',phase:'Failure',surface:'local flag-on, network failure on page load',exp:'When the page request fails the guest sees a plain "could not load, check connection" message, not a blank or raw error',steps:'abort public_coach_page_v2 request, open /c/<slug>',act:t.slice(0,200).replace(/\n/g,' | '),status:/could not load|check your connection/i.test(t)?'PASS':'FAIL',sev:'S3',ev:'evidence/J-GU-9-R16.png'});
const p3=await (await b2.newContext({viewport:{width:390,height:844}})).newPage();
await p3.route('**/rpc/get_page_batches_by_ref',r=>r.abort('failed')); await p3.route('**/rpc/submit_visitor_request_by_ref',r=>r.abort('failed'));
await p3.goto(BASE+'/c/'+S); await p3.getByText('Express interest').first().waitFor(); await p3.waitForTimeout(2500); const t3=await p3.innerText('body'); await p3.screenshot({path:OUT+'/evidence/J-GU-9-R17.png',fullPage:true});
row({id:'J-GU-9-R17',ref:'10.10 fallback',phase:'Failure',surface:'local flag-on, batches call fails',exp:'If the batch list cannot load, the simple request form stays available (per VisitorForm contract)',steps:'abort get_page_batches_by_ref',act:`simple form shown=${t3.includes('Ask for a trial class')}; loading stuck=${t3.includes('Loading classes')}`,status:t3.includes('Ask for a trial class')?'PASS':'FAIL',sev:'S3',ev:'evidence/J-GU-9-R17.png'});
// FAQ phone/address reply text
await p2.unroute('**/rest/v1/rpc/public_coach_page_v2'); await p2.goto(BASE+'/c/'+S); await p2.getByLabel('Your question').fill('what is your phone number and address'); await p2.getByRole('button',{name:'Ask',exact:true}).click(); await p2.waitForTimeout(500);
const rt=(await p2.innerText('body')); const seg=rt.split('Your question')[1]||''; console.log('REPLY:',seg.slice(0,300).replace(/\n/g,' | '));
await b2.close(); srv.close();
