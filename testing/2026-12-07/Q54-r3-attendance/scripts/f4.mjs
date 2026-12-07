export default async function({getPage,L,log}){ const p=await getPage('coach'); log(p.isClosed()+' '+p.url()); }
