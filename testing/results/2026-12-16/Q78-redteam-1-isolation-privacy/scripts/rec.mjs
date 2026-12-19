import fs from 'fs';
const dir=new URL('../',import.meta.url).pathname;
const SHA='2182887143fd5542d46e2b007b7467a763a48b17';
const H=['row_id','plan_ref','persona','phase','surface','expected_before_run','steps','actual','status','reason_if_not_pass','evidence','severity_guess','build_sha'];
const q=v=>{v=String(v??'');return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;};
if(!fs.existsSync(dir+'RESULTS.csv'))fs.writeFileSync(dir+'RESULTS.csv',H.join(',')+'\n');
export function rec(r){
  const row=[r.id,r.plan,r.persona,r.phase||'9 attack',r.surface,r.expected,r.steps,r.actual,r.status,r.reason||'',r.evidence||'',r.sev||'',SHA];
  fs.appendFileSync(dir+'RESULTS.csv',row.map(q).join(',')+'\n');
  console.log(r.status,r.id,'|',String(r.actual).slice(0,160));
}
export const brief=(r)=>`HTTP ${r.status} ${JSON.stringify(r.body).slice(0,140)}`;
export const emptyOrDenied=(r)=> (r.status>=400) || (r.status===200 && (Array.isArray(r.body)?r.body.length===0:(r.body===null||r.body===''||r.body===false)));
export const evid=(name,obj)=>{fs.writeFileSync(dir+'evidence/'+name+'.json',JSON.stringify(obj,null,1));return 'evidence/'+name+'.json';};
