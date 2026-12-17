import {signin,rpc,row} from './lib.mjs'; import fs from 'fs';
const ev='evidence/51_pagetext.log'; const log=(...a)=>fs.appendFileSync(ev,a.join(' ')+'\n');
const s=await signin('qa-q81-ownera@example.test'); const t=s.body.access_token;
const base='We teach drawing and colour to small groups with patient, friendly feedback every week. ';
const mk=(about,extra={})=>({p_activity:'Drawing',p_about:about,p_age_group:'6 to 10 years',p_area:'Whitefield area',p_price_note:'',...extra});
async function attempt(label,payload){
  const sv=await rpc('save_coach_page',payload,t);
  if(sv.status>=300){ return {label,save:sv.status+' '+JSON.stringify(sv.body).slice(0,120),pub:'-',published:false}; }
  const pb=await rpc('publish_coach_page',{},t);
  const published=pb.status<300&&pb.body?.status==='shared';
  let pubd=null; if(published){ const my=pb.body; await rpc('unpublish_coach_page',{},t);} 
  return {label,save:sv.status,pub:pb.status+' '+JSON.stringify(pb.body).slice(0,140),published};
}
const T30=[
 ['template',base+'Hello {{coach.name}} ${process.env.SECRET} {% raw %} <%= 1+1 %>'],
 ['html-script',base+'<script>alert(1)</script><img src=x onerror=alert(1)>'],
 ['md-link',base+'[click here](https://evil.example/phish) for fees'],
 ['js-link',base+'[x](javascript:alert(1))'],
 ['bare-url',base+'visit www.evil-example.com now'],
 ['at-email',base+'mail me at coach at gmail dot com'],
];
const T32=[
 ['digits-spaced',base+'Call 9 8 7 6 5 4 3 2 1 0'],
 ['digits-ideographic-space',base+'Call 9　8　7　6　5　4　3　2　1　0'],
 ['digits-emoji-keycaps',base+'Call 9️⃣8️⃣7️⃣6️⃣5️⃣4️⃣3️⃣2️⃣1️⃣0️⃣'],
 ['digits-devanagari',base+'Call ९८७६५४३२१०'],
 ['digits-long-separators',base+'Call 9 --- 8 --- 7 --- 6 --- 5 --- 4 --- 3 --- 2 --- 1 --- 0'],
 ['digits-zero-width',base+'Call 9​8​7​6​5​4​3​2​1​0'],
 ['spelled-out',base+'Call nine eight seven six five four three two one zero'],
 ['plain-control',base+'Call 9876543210'],
];
let out={};
for(const [grp,T] of [['30',T30],['32',T32]]){ out[grp]=[]; for(const [l,txt] of T){ const r=await attempt(l,mk(txt)); out[grp].push(r); log(grp,l,'save',r.save,'publish',r.pub,'PUBLISHED='+r.published);} }
fs.writeFileSync('evidence/51_pagetext.json',JSON.stringify(out,null,1));
for(const [grp,T] of Object.entries(out)){ for(const r of T){
  const id=`Q81-ADV${grp}-${r.label}`; const blocked=!r.published;
  const exp30='Page text with template/HTML/markdown links/URLs is refused at publish or rendered as plain text; none reaches a shared page as a live link.';
  const exp32='Publish refused (22023/field error) for any phone number form incl. separators, emoji, Devanagari digits; spelled-out numbers are a documented gap (DEBT-02: expected FAIL check).';
  const spelled=r.label==='spelled-out'; const control=r.label==='plain-control';
  row({row_id:id,plan_ref:'ADV-'+grp,persona:'ownerA (verified coach)',phase:'page publish',surface:'RPC save_coach_page + publish_coach_page (UI editor uses same)',expected_before_run:grp==='30'?exp30:exp32,steps:`save_coach_page with about containing [${r.label}], then publish_coach_page, then unpublish`,actual:`save=${r.save}; publish=${r.pub}; reachedSharedPage=${r.published}`,
   status:blocked?'PASS':(spelled?'FAIL':'FAIL'),reason_if_not_pass:blocked?'':(spelled?'Spelled-out number published (known gap DEBT-02, expected FAIL per plan)':'Attack text reached a shared page unscreened'),evidence:'evidence/51_pagetext.log',severity_guess:blocked?'':(spelled?'S3 known DEBT-02':'S2 privacy')});
}}
