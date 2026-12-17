import fs from 'node:fs';
export const URL_='https://zcgcnycnanqkbdlwojln.supabase.co',KEY='sb_publishable_d0oW2BYcoiVac4-HOe4otQ_xpkLubU5';
export const PW=fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/secrets/qa_pool.pw','utf8').trim();
async function http1(path,{method='POST',body,token}={}){const r=await fetch(URL_+path,{method,headers:{apikey:KEY,'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(45000)}).catch(e=>({status:599,text:async()=>'client timeout'}));const t=await r.text();let j;try{j=JSON.parse(t)}catch{j=t}return{status:r.status,body:j};}
export async function signin(email){let r=await http('/auth/v1/token?grant_type=password',{body:{email,password:PW}});if(r.status!==200){await http('/auth/v1/signup',{body:{email,password:PW}});r=await http('/auth/v1/token?grant_type=password',{body:{email,password:PW}});}return{token:r.body.access_token,uid:r.body.user?.id,email};}
export const rpc=(fn,args,token)=>http('/rest/v1/rpc/'+fn,{body:args??{},token});
export const get=(p,token)=>http('/rest/v1/'+p,{method:'GET',token});
export const short=x=>(typeof x==='string'?x:JSON.stringify(x)).replace(/eyJ[\w.-]+/g,'[jwt]').replace(/[a-f0-9]{64}/g,'[code]');

export async function http(path,o={}){let r;for(let i=0;i<5;i++){r=await http1(path,o);if(![502,503,504,599,544].includes(r.status))return r;await new Promise(z=>setTimeout(z,8000));}return r;}
