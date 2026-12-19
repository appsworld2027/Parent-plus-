export default async function({S,L,log,mk,signIn}){ const o=await mk('dev2',[390,844]); S.dev2.page=o.page; await signIn(o.page,'coach'); log('dev2 signed in'); }
