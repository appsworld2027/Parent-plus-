// renders selected vitest verbose lines into an image so logic-level rows have a screenshot of the executed test output
import {chromium} from './lib.mjs'; import fs from 'node:fs';
const D=new URL('..',import.meta.url).pathname; const map=JSON.parse(fs.readFileSync(D+'scripts/vmap.json','utf8'));
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']}); const p=await b.newPage({viewport:{width:900,height:300}});
for(const [id,[file,pat]] of Object.entries(map)){
  const lines=fs.readFileSync(D+'vitest/'+file,'utf8').split('\n').filter(l=>/✓|×|Tests |Test Files/.test(l)&&(new RegExp(pat+'|Tests |Test Files')).test(l)).map(l=>l.replace(/&/g,'&amp;').replace(/</g,'&lt;').slice(0,150));
  await p.setContent(`<body style="margin:12px;background:#fff;font:12px monospace"><b>vitest output (${file}) for ${id}</b><pre>${lines.join('\n')}</pre>`);
  await p.screenshot({path:D+'screenshots/'+id+'--90-vitest-output.png',fullPage:true});
}
await b.close();
