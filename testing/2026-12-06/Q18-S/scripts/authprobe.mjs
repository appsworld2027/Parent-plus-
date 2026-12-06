import { client, load, PW } from './lib.mjs'; import fs from 'node:fs';
const s=load(); const out={};
const c=client();
const a=await c.auth.signInWithPassword({email:s.emails.ownerX,password:'Wrong-password-q28-xx'}); const b=await c.auth.signInWithPassword({email:'qa-q28-0409-nobody@example.test',password:'Wrong-password-q28-xx'});
out.enum_signin={existing:[a.error?.status,a.error?.message,a.error?.code],missing:[b.error?.status,b.error?.message,b.error?.code]};
const su=await c.auth.signUp({email:s.emails.ownerX,password:'Another-long-pass-q28'}); out.enum_signup_existing={error:su.error?.message??null,user_identities:su.data?.user?.identities?.length??null,session:!!su.data?.session};
const t0=Date.now(); const r1=await c.auth.resetPasswordForEmail(s.emails.ownerX); const r2=await c.auth.resetPasswordForEmail('qa-q28-0409-nobody@example.test'); out.enum_recover={existing:r1.error?.message??'ok',missing:r2.error?.message??'ok'};
// leaked/weak password at the service (S-01 step 3): server-side check
const w=await c.auth.signUp({email:'qa-q28-0409-weakpw@example.test',password:'password1234567'}); out.server_weak_password={error:w.error?.message??null,code:w.error?.code??null,created:!!w.data?.user};
const w2=await c.auth.signUp({email:'qa-q28-0409-shortpw@example.test',password:'abc12'}); out.server_short_password={error:w2.error?.message??null,code:w2.error?.code??null,created:!!w2.data?.user};
// rate limit on sign-in with wrong password, own account, 15 attempts
const codes=[]; for(let i=0;i<15;i++){ const r=await c.auth.signInWithPassword({email:s.emails.ownerY,password:'Wrong-password-q28-'+i}); codes.push(r.error?.status+':'+(r.error?.code??'')); }
out.signin_bruteforce_15=codes;
const ok=await c.auth.signInWithPassword({email:s.emails.ownerY,password:PW}); out.owner_after_bruteforce_can_sign_in=!ok.error;
// tampered token
const tok=ok.data.session.access_token; const parts=tok.split('.'); const pl=JSON.parse(Buffer.from(parts[1],'base64url')); pl.sub=s.ownerXUser; const forged=[parts[0],Buffer.from(JSON.stringify(pl)).toString('base64url'),parts[2]].join('.');
const res=await fetch(`${(await import('./lib.mjs')).URL_}/rest/v1/academies?select=id,name`,{headers:{apikey:(await import('./lib.mjs')).KEY,Authorization:'Bearer '+forged}}); out.forged_jwt={status:res.status,body:(await res.text()).slice(0,160)};
// sign-out revokes refresh token
const rt=ok.data.session.refresh_token; await c.auth.signOut(); const c2=client(); const rr=await c2.auth.refreshSession({refresh_token:rt}); out.refresh_after_signout={error:rr.error?.message??null,session:!!rr.data?.session};
fs.writeFileSync(process.argv[2],JSON.stringify(out,null,1)); console.log(JSON.stringify(out,null,1));
