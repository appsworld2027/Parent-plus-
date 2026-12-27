import {createServer} from 'node:tls';import {connect} from 'node:net';import {readFileSync} from 'node:fs';
const d='/tmp/claude-0/s/088294314898/scratchpad/';
createServer({key:readFileSync(d+'k.pem'),cert:readFileSync(d+'c.pem'),ALPNProtocols:['http/1.1']},s=>{const c=connect(54321,'127.0.0.1');s.pipe(c);c.pipe(s);s.on('error',()=>c.destroy());c.on('error',()=>s.destroy())}).listen(54322,'127.0.0.1');
