import {signin,rpc,get,short} from './q.mjs';
for(const n of ['owner','coach','admin','parenta','parentb','tutor']){const c=await signin(`qa-q75-${n}@example.test`);console.log(n,!!c.token,c.uid?.slice(0,8));}
