import * as P from './proto2.mjs'; import * as H from './h5.mjs';
export default async function({browser,log}){ const {ctx,p}=await P.open(browser);
  await P.to(p,'families'); log('v4 families: '+(await H.text(p,1800)).replace(/\n/g,' | ').slice(60,900)); await P.shot(p,'coach-w1-families-SC-014','10-v4-families');
  const ids=await p.evaluate(()=>__P.S.students.slice(0,6).map(s=>[s.id,s.name,s.link])); log(JSON.stringify(ids)); const unlinked=ids.find(s=>!/Connected/.test(s[2]||''))||ids[0]; const linked=ids.find(s=>/Connected/.test(s[2]||''))||ids[1];
  await P.to(p,'invite',unlinked[0]); log('v4 invite: '+(await H.text(p,1500)).replace(/\n/g,' | ').slice(60,700)); await P.shot(p,'coach-w1-families-SC-014','11-v4-invite');
  await P.to(p,'pview',linked[0]); log('v4 pview: '+(await H.text(p,1500)).replace(/\n/g,' | ').slice(60,700)); await P.shot(p,'coach-w1-families-SC-014','12-v4-pview'); await ctx.close(); }
