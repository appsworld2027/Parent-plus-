import {signin,rpc} from './lib.mjs';
const t=(await signin('qa-q81-ownera@example.test')).body.access_token;
const base='We teach drawing and colour to small groups with patient, friendly feedback every week. ';
for(const [l,x] of [['spelled','Call nine eight seven six five four three two one zero'],['script','<script>alert(1)</script>'],['template','Hello {{coach.name}} ${process.env.SECRET}']]){
 const sv=await rpc('save_coach_page',{p_activity:'Drawing',p_about:base+x,p_age_group:'6 to 10 years',p_area:'Whitefield area',p_price_note:''},t);
 const pb=await rpc('publish_coach_page',{},t);
 const b=pb.body; console.log(l,sv.status,pb.status,'status=',b?.status,'keys=',Object.keys(b||{}).join(','),'about=',b?.about?.slice(80), 'errors=',JSON.stringify(b?.errors||b?.field_errors||'').slice(0,200), 'token', b?.token?.slice(0,4));
 await rpc('unpublish_coach_page',{},t);
}
