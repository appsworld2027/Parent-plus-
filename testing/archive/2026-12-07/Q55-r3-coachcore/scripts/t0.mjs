const {sess,tab}=await import('./s.mjs?'+Date.now());
export default async function(env){ const {page}=await sess(env,'coach'); env.log(await env.L.text(page,300)); }
