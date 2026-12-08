export default async function({parent:page,L,log}){ log((await L.text(page,1200)).replace(/\n+/g,' / ')); log(page.url()); await L.shot(page,'debug','now'); }
