export default async function({S,L,log}){ const page=S.coach.page; log((await L.text(page,3000)).split('\n').slice(4,50).join(' | ')); log(page.url()); }
