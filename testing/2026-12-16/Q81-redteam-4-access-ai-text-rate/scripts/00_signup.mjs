import {signup,signin,PW} from './lib.mjs';
for (const n of ['parenta','parentb','ownera','ownerb','coachstaff','weakpw','enum']) {
  const e=`qa-q81-${n}@example.test`;
  if(n==='weakpw'||n==='enum') continue;
  let r=await signup(e); console.log(e,r.status, r.body?.user?.id||JSON.stringify(r.body).slice(0,150), !!r.body?.access_token);
}
