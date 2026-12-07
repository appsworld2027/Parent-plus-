import * as H from './h2.mjs';
export default async function({pages,L,log}){ const page=pages.coach2;
  log('today (draft only): '+await H.today(page)); await H.shotAt(page,'coach-needs-you-SC-006','02-today-draft-only-still-1','1 child needs feedback');
}
