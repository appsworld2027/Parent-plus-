export default async function({S,L,log}){ const pp=S.parent.page; log(await L.text(pp,2500)); log(JSON.stringify(await L.buttons(pp))); await L.shot(pp,'dbg','parent-home'); }
