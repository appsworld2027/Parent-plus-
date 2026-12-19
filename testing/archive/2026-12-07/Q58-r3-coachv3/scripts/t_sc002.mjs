import * as H from './h.mjs';
export default async function({pages,L,log}){ const page=pages.coach2;
  await H.tab(page,'Today'); log(await H.needs(page)); await H.shotAt(page,'coach-needs-you-SC-002','02-one-child','1 child needs feedback'); }
