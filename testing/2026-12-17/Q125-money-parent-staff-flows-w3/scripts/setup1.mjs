import {rpc,get,load,save,uuid,short,http,PW,URL_,KEY} from './lib.mjs';
async function signin(name){
  const email=`qa-q125-${name}@example.test`;
  let r=await http('/auth/v1/token?grant_type=password',{body:{email,password:PW}});
  if(r.status!==200){const s=await http('/auth/v1/signup',{body:{email,password:PW}});console.log('signup',name,s.status);r=await http('/auth/v1/token?grant_type=password',{body:{email,password:PW}});
    if(r.status!==200)throw new Error('signin fail '+name+' '+r.status+' '+short(r.body));}
  const s=load();s[name]={...(s[name]||{}),token:r.body.access_token,uid:r.body.user.id,email};save(s);return s[name];
}
for(const n of ['owner','coach','admin','parent','parent2','tutor']){const t=Date.now();const x=await signin(n);console.log(n,x.uid.slice(0,8),Date.now()-t,'ms');}
