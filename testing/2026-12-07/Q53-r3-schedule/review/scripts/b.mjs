export default async function({S,L,log}){ const page=S.coach.page;
 log((await L.text(page,2500)).split('\n').filter(l=>/approv|connect|Parent|could|retry|pending/i.test(l)).join(' | '));
}
