// Lane P7N (P307): a local mail catcher for the sign-in service (port 1025). Nothing leaves the machine. node p7_mail.mjs <folder>; each e-mail becomes <folder>/<time>.eml
import { createServer } from 'node:net'; import { mkdirSync, writeFileSync } from 'node:fs';
const D = process.argv[2]; mkdirSync(D, { recursive: true });
createServer(s => { let buf = '', data = null; const say = t => s.write(t + '\r\n'); say('220 local'); s.on('error', () => {});
  s.on('data', c => { buf += c; let i; while ((i = buf.indexOf('\r\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 2);
    if (data !== null) { if (l === '.') { writeFileSync(`${D}/${Date.now()}-${Math.random().toString(36).slice(2, 6)}.eml`, data); data = null; say('250 kept'); } else data += l + '\n'; continue; }
    if (/^EHLO/i.test(l)) { s.write('250-local\r\n250 8BITMIME\r\n'); } else if (/^DATA/i.test(l)) { data = ''; say('354 go'); } else if (/^QUIT/i.test(l)) { say('221 bye'); s.end(); } else say('250 ok'); } }); }).listen(1025, '127.0.0.1');
