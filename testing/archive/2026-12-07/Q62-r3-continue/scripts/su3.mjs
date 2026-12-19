export default async function({S,L,log,q}){ const page=S.coach.page;
 log(await L.text(page,1500));
}
