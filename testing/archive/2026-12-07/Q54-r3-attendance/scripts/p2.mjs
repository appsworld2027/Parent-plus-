import fs from 'node:fs';
export default async function({getPage,L,log,E}){ const page=await getPage('coach');
 await page.getByLabel('Invitation guardian email').fill(E('parent')); await page.getByRole('checkbox',{name:'I checked the intended guardian email'}).click();
 await page.getByRole('button',{name:'Create Parent invitation'}).click(); await page.waitForTimeout(4000);
 const t=await L.text(page,6000); const m=t.match(/\b[A-Z0-9]{4}-[A-Z0-9]{4}(-[A-Z0-9]{4})?\b/)||t.match(/code[^\n]*\n?([A-Z0-9-]{6,})/i);
 log(t.split('\n').filter(l=>/invit|code/i.test(l)).slice(0,6).join(' / ')); if(m){ fs.writeFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/Q54/code.txt',m[1]&&m[0].length<12?m[0]:m[0],{mode:0o600}); log('code captured len '+m[0].length);} }
