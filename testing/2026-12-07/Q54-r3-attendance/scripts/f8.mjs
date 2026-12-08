import {goStudents} from './h.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coach2'); await goStudents(p); await p.waitForTimeout(2500); log('C2 nobody flagged: badges='+await p.locator('[aria-label="Has a safety note"]').count()+' alerts='+JSON.stringify(await p.getByRole('alert').allInnerTexts())); await L.shot(p,'safety-indicator-SI-C2','01-nobody-flagged'); }
