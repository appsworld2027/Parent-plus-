// serve.mjs <dir> <port>: the export with vercel.json's rules: 404 + one-year cache under /_expo/, security headers, index.html otherwise
import {createServer} from 'node:http';import {createReadStream,existsSync,statSync} from 'node:fs';import {join,extname} from 'node:path';
const [dir,port]=process.argv.slice(2),T={'.html':'text/html','.js':'application/javascript','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.ttf':'font/ttf','.json':'application/json'};
createServer((q,r)=>{const p=decodeURIComponent(new URL(q.url,'http://x').pathname);let f=join(dir,p);const st=/^\/(_expo|assets)\//.test(p),ok=existsSync(f)&&!statSync(f).isDirectory();
 const h={'X-Content-Type-Options':'nosniff',...(st&&{'Cache-Control':'public, max-age=31536000, immutable'})};
 if(st&&!ok){r.writeHead(404,h).end('no');return;} if(!ok)f=join(dir,'index.html');r.writeHead(200,{...h,'Content-Type':T[extname(f)]??'application/octet-stream'});createReadStream(f).pipe(r);}).listen(+port,'127.0.0.1');
