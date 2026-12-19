export default async function({S,L,log}){ const page=S.coach.page; log((await L.text(page,6000)).split('\n').filter(l=>/onnect|approv|claim|Parent/i.test(l)).join(' | ')); }
