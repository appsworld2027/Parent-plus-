import * as P from './proto2.mjs'; import * as H from './h4.mjs';
export default async function({browser,log}){ const {ctx,p}=await P.open(browser);
  await P.to(p,'today'); log('today: '+(await H.text(p,1500)).replace(/\n/g,' | ')); log(JSON.stringify(await p.evaluate(()=>({view:__P.S.view,role:__P.S.role,views:Object.keys(__P.V)}))));
  await P.shot(p,'setup','proto-today'); await ctx.close(); }
