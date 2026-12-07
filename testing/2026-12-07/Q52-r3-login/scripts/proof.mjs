// Renders captured API/log evidence (text from logs/*.log) into a PNG so API-only checks have a screenshot. Usage: node proof.mjs <json file>
import fs from 'node:fs'; import {createRequire} from 'node:module'; const {chromium}=createRequire(import.meta.url)('playwright');
const items=JSON.parse(fs.readFileSync(process.argv[2],'utf8')); const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']}); const p=await b.newPage({viewport:{width:900,height:400}});
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
for(const it of items){ await p.setContent(`<body style="font:13px monospace;background:#fff;color:#111;padding:14px;white-space:pre-wrap;word-break:break-word"><b>${esc(it.title)}</b>\n(captured from the hosted preview run, log file ${esc(it.log)}; rendered here as text evidence)\n\n${esc(it.lines.join('\n'))}</body>`); const h=await p.evaluate(()=>document.body.scrollHeight); await p.setViewportSize({width:900,height:Math.min(Math.max(h+20,200),1800)}); await p.screenshot({path:it.out}); }
await b.close();
