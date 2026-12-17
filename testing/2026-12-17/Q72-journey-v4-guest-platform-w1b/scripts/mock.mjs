import {require,PREVIEW} from './lib.mjs';
export const {chromium}=require('playwright');
export const SB='zcgcnycnanqkbdlwojln.supabase.co';
export const fixture=(o={})=>({coach_name:'Meera Fictional',activity:'Drawing and painting',about:'Friendly weekend art classes for young learners. Fictional QA page for testing.',age_group:'6 to 12',area:'Koramangala, Bengaluru',price_note:'Monthly fee on request',slug:'qa72-art',experience:'Five years teaching art.',qualifications:'Diploma in fine arts',philosophy:'Every child can draw.',teaching_modes:['offline','online'],programmes:[{name:'Sketching basics',outcomes:['Hold a pencil well','Draw simple shapes']}],contact_channels:['whatsapp'],photo_path:null,theme_key:null,pack:'general',timings:[{label:'Saturday Sketch Club',day:'Sat',time:'10:00',minutes:60,seats:4},{label:'Class group',day:'Tue',time:'17:00',minutes:45,seats:null}],...o});
// mode: 'ok' | 'null' | 'abort' | 'hang' ; calls recorded
export async function setup(ctx,{mode='ok',page=fixture(),batches=[],submit='ok',delay=0}={}){
  const calls=[];
  await ctx.route(`https://${SB}/**`,async route=>{
    const u=new URL(route.request().url());const name=u.pathname.split('/').pop();let body=null;try{body=route.request().postData()}catch{}
    calls.push({name,body});
    const json=(d,s=200)=>route.fulfill({status:s,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(d)});
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}});
    if(u.pathname.includes('/auth/'))return json({},401);
    if(name==='public_coach_page_v2'){if(mode==='abort')return route.abort('internetdisconnected');if(mode==='hang')return;if(delay)await new Promise(r=>setTimeout(r,delay));return json(mode==='null'?null:page);}
    if(name==='get_shared_coach_faq_by_ref')return json({fees:'Rs 500 per month.',bring:'A sketchbook.'});
    if(name==='get_page_batches_by_ref')return json(batches);
    if(name.startsWith('submit_visitor')){if(submit==='abort')return route.abort('internetdisconnected');if(delay)await new Promise(r=>setTimeout(r,delay));return json(submit==='ok'?true:null,submit==='ok'?200:400);}
    return json(null);
  });
  return calls;
}
