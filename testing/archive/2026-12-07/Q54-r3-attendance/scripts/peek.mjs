export default async function({getPage,L,log,q}){
  const page=await getPage(q.get('role')||'coach'); log(page.url()); log((await L.text(page,2500)).replace(/\n+/g,' | ')); log(JSON.stringify(await L.btns(page)));
}
