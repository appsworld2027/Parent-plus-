import fs from 'fs';
export const URL_='https://zcgcnycnanqkbdlwojln.supabase.co', KEY='sb_publishable_d0oW2BYcoiVac4-HOe4otQ_xpkLubU5';
export const PW=fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/secrets/qa_pool.pw','utf8').trim();
export const PREVIEW='https://parent-plus-varcel-2vilf55gz-appsworld2027.vercel.app';
export async function auth(path,body){const r=await fetch(`${URL_}/auth/v1/${path}`,{method:'POST',headers:{apikey:KEY,'content-type':'application/json'},body:JSON.stringify(body)});return {status:r.status,json:await r.json()};}
export async function signIn(email){let r=await auth('token?grant_type=password',{email,password:PW});if(r.status!==200){await auth('signup',{email,password:PW});r=await auth('token?grant_type=password',{email,password:PW});}return r.json;}
export async function rpc(name,args,jwt){const h={apikey:KEY,'content-type':'application/json'};if(jwt)h.authorization='Bearer '+jwt;const r=await fetch(`${URL_}/rest/v1/rpc/${name}`,{method:'POST',headers:h,body:JSON.stringify(args??{})});const t=await r.text();let j;try{j=JSON.parse(t)}catch{j=t}return {status:r.status,json:j};}
export async function rest(path,jwt,opts={}){const h={apikey:KEY,...(opts.headers||{})};if(jwt)h.authorization='Bearer '+jwt;const r=await fetch(`${URL_}/rest/v1/${path}`,{...opts,headers:h});const t=await r.text();let j;try{j=JSON.parse(t)}catch{j=t}return {status:r.status,json:j};}
