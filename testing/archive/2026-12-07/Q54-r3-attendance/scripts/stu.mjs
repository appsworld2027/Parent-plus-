import {goStudents} from './h.mjs';
export default async function({getPage,L,log}){ const page=await getPage('coach'); await goStudents(page); await page.waitForTimeout(1500); log((await L.text(page,2500)).replace(/\n+/g,' | ')); }
