import fs from 'node:fs';
export default async function({getPage,L,log,cache}){ const page=await getPage('coach'); await cache['coach390x844'].ctx.grantPermissions(['clipboard-read','clipboard-write'],{origin:L.BASE});
 await page.getByRole('button',{name:'Copy Parent invitation'}).click(); await page.waitForTimeout(800);
 const c=(await page.evaluate(()=>navigator.clipboard.readText().catch(e=>'ERR '+e))).trim(); log('clipboard len '+c.length+' '+(c.startsWith('ERR')?c:'')); if(c&&!c.startsWith('ERR')) fs.writeFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/Q54/code.txt',c.match(/[A-Z0-9][A-Z0-9-]{5,}/)?.[0]||c,{mode:0o600}); }
