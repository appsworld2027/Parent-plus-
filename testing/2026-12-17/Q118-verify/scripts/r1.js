const {h,PW}=require('./rest');(async()=>{
let r;for(let i=0;i<3;i++){r=await h('/auth/v1/token?grant_type=password',{email:'qa-q118-coach@example.test',password:PW});console.log('signin',r.status,r.ms);if(r.status===200)break;}
if(r.status!==200)return;const t=r.j.access_token;
for(const fn of ['list_pending_changes','coach_overview_summary']){const x=await h('/rest/v1/rpc/'+fn,{},t);console.log(fn,x.status,x.ms,JSON.stringify(x.j).slice(0,160));}
const pr=await h('/rest/v1/profiles?select=id,display_name&limit=3',null,t,'GET');console.log('profiles',pr.status,JSON.stringify(pr.j).slice(0,100));
})()
