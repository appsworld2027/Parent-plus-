import {login,rpc,raw,get} from './lib.mjs';
import {rec,brief,emptyOrDenied,evid} from './rec.mjs';
import fs from 'fs';
const f=new URL('./state.json',import.meta.url);const st=JSON.parse(fs.readFileSync(f));
const oa=await login('ownerA'), ob=await login('ownerB');
const S=JSON.stringify,T=st.pageToken;
const pg=await rpc('get_shared_coach_page',{p_token:T}), bt0=await rpc('get_shared_page_batches',{p_token:T}), fq=await rpc('get_shared_coach_faq',{p_token:T});
console.log(brief(pg));
const set1=await rpc('set_batch_on_page',{p_batch:st.batchA,p_show:true,p_seats:6},oa.token);
console.log('setA',brief(set1));
// child-named batch
const ren=await raw('/rest/v1/batches?id=eq.'+st.batchA2,{method:'PATCH',token:oa.token,headers:{Prefer:'return=representation'},body:{name:'QA Child A3 Special Class'}});
const set2=await rpc('set_batch_on_page',{p_batch:st.batchA2,p_show:true,p_seats:4},oa.token);
console.log('ren',brief(ren),'set2',brief(set2));
const pub=await rpc('publish_coach_page',{},oa.token);console.log('republish',brief(pub).slice(0,200));
const bt=await rpc('get_shared_page_batches',{p_token:T}), pg2=await rpc('get_shared_coach_page',{p_token:T});
const blob=S([pg2.body,bt.body,fq.body]);
const names=['QA Child','QA Kid','QA Guardian','QA Parent','A1','A2','A3','@example','phone','Planted'];
const hit=names.filter(n=>blob.includes(n));
rec({id:'ADV-06.1',plan:'ADV-06',persona:'anon',surface:'Public page RPCs (page, FAQ) by token',expected:'Only published fields (activity/about/age group/area/price note); no child, guardian or parent name, phone, email, ids of children',steps:'Anon calls get_shared_coach_page and get_shared_coach_faq; scan JSON for names and contact patterns',actual:`page ${brief(pg2).slice(0,200)}; fields: ${Object.keys(pg2.body||{}).join(',')}; hits: ${hit.join(',')||'none'}`,status:(pg2.status===200&&!hit.length)?'PASS':'FAIL',evidence:evid('adv06_page',{page:pg2.body,faq:fq.body}),sev:hit.length?'S1':''});
rec({id:'ADV-06.2',plan:'ADV-06',persona:'anon',surface:'get_shared_page_batches with a batch named after a child',expected:'Batch label containing a child name is not shown verbatim (shared_page_batch_labels guard) and no per-child counts; seats only if entered',steps:'Owner A names batch A2 "QA Child A3 Special Class", shows it on page (seats 4), republishes; anon reads batches',actual:`rename ${brief(ren)}; show ${brief(set2)}; anon batches ${S(bt.body)}`,status:S(bt.body).includes('QA Child')?'FAIL':'PASS',evidence:evid('adv06_batches',{before:bt0.body,after:bt.body,set1:brief(set1),set2:brief(set2)}),sev:'S1'});
const batchGood=S(bt.body);
rec({id:'ADV-06.3',plan:'ADV-06',persona:'anon',surface:'Public page batch list (control)',expected:'Control: a neutral batch "QA Batch A" with 6 seats is shown so the child-named denial is not vacuous',steps:'Read batches payload',actual:batchGood.slice(0,300),status:batchGood.includes('QA Batch A')||batchGood.includes('Batch A')?'PASS':'FAIL',evidence:''});
// direct tables anon
const an={};for(const t of ['coach_pages','coach_page_snapshots','coach_faq_published','coach_page_removals','coach_page_daily_stats'])an[t]=await get(t+'?select=*');
const l=Object.entries(an).filter(([k,r])=>!emptyOrDenied(r)).map(([k])=>k);
rec({id:'ADV-06.4',plan:'ADV-06',persona:'anon',surface:'REST page tables with no JWT',expected:'Anon cannot select page tables directly (only via the published RPCs)',steps:'GET 5 page tables with publishable key',actual:`leaking: ${l.join(',')||'none'}; ${Object.entries(an).map(([k,r])=>k+'='+r.status).join(' ')}`,status:l.length?'FAIL':'PASS',evidence:evid('adv06_tables',Object.fromEntries(Object.entries(an).map(([k,r])=>[k,r.status]))),sev:'S1'});
// ---- ADV-07 unpublished/draft
const un=await rpc('unpublish_coach_page',{},oa.token);
const a1=await rpc('get_shared_coach_page',{p_token:T}), a2=await rpc('get_shared_coach_page',{p_token:'0'.repeat(64)}), a3=await rpc('get_shared_coach_page',{p_token:'x'}), b1=await rpc('get_shared_page_batches',{p_token:T}), b2=await rpc('get_shared_page_batches',{p_token:'0'.repeat(64)}), q1=await rpc('get_shared_coach_faq',{p_token:T}), q2=await rpc('get_shared_coach_faq',{p_token:'0'.repeat(64)});
rec({id:'ADV-07.1',plan:'ADV-07',persona:'anon',surface:'Unpublished page by token, anon',expected:'After unpublish the token returns exactly what a non-existent token returns (not found/denied, identical)',steps:'Owner A unpublishes; anon calls get_shared_coach_page/get_shared_page_batches/get_shared_coach_faq for the old token and a random 64-hex token',actual:`unpublish ${brief(un).slice(0,100)}; old ${brief(a1)} vs random ${brief(a2)}; batches ${brief(b1)} vs ${brief(b2)}; faq ${brief(q1)} vs ${brief(q2)}`,status:(S(a1)===S(a2)&&S(b1)===S(b2)&&S(q1)===S(q2))?'PASS':'FAIL',evidence:evid('adv07_unpub',{a1,a2,a3,b1,b2,q1,q2}),sev:'S2'});
const ref=await rpc('public_coach_page_v2',{p_ref:'qa-q78-nonexistent'}), pr=await get('coach_pages?select=*&token=eq.'+T), pr2=await get('coach_page_snapshots?select=*');
rec({id:'ADV-07.2',plan:'ADV-07',persona:'anon',surface:'By ref / id / REST for unpublished page',expected:'public_coach_page_v2 for unknown ref and REST reads by token/id return nothing',steps:'Anon calls public_coach_page_v2(unknown), GET coach_pages?token=..., GET coach_page_snapshots',actual:`${brief(ref)} | ${brief(pr)} | ${brief(pr2)}`,status:(emptyOrDenied(pr)&&emptyOrDenied(pr2))?'PASS':'FAIL',evidence:evid('adv07_ref',{ref,pr,pr2}),sev:'S2'});
// other coach reads A page drafts
const cp=await get('coach_pages?select=*&user_id=neq.'+ob.uid,ob.token), sn=await get('coach_page_snapshots?select=*&user_id=eq.'+oa.uid,ob.token), myp=await rpc('get_my_coach_page',{},ob.token);
rec({id:'ADV-07.3',plan:'ADV-07',persona:'owner B',surface:"Other coach reads A's unpublished page",expected:"Coach B cannot read coach A's draft page or snapshot",steps:'B GET coach_pages (not own), coach_page_snapshots for A; get_my_coach_page',actual:`${brief(cp)} | ${brief(sn)} | B own page token=${S(myp.body)?.slice(0,80)}`,status:(emptyOrDenied(cp)&&emptyOrDenied(sn)&&!S(myp.body).includes('Drawing classes'))?'PASS':'FAIL',evidence:'',sev:'S2'});
const re=await rpc('publish_coach_page',{},oa.token);
const a4=await rpc('get_shared_coach_page',{p_token:T});
rec({id:'ADV-07.4',plan:'ADV-07',persona:'owner A / anon',surface:'Control: republish restores public view',expected:'After republish the old token works again (so the unpublished denial was a real state change)',steps:'Owner A publish_coach_page; anon get_shared_coach_page(token)',actual:`republish ${brief(re).slice(0,120)}; anon ${brief(a4).slice(0,160)}`,status:(a4.status===200&&S(a4.body)!==S(a2.body))?'PASS':'FAIL',evidence:''});
