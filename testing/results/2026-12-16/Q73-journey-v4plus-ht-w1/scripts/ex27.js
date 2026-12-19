const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
const {signin,rpc}={};
(async()=>{
const {execSync}=require('child_process');
const tok=execSync("node --input-type=module -e \"import {signin,rpc} from './q.mjs';const c=await signin('qa-q73-coach@example.test');const r=await rpc('get_my_coach_page',{},c.token);console.log(r.body.token)\"",{cwd:__dirname}).toString().trim();
require('fs').writeFileSync('/tmp/claude-0/s/934626150196/scratchpad/q73-token.txt',tok);
const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
p.on('response',r=>{if(r.url().includes('supabase'))console.log(r.request().method(),r.url().split('supabase.co')[1].slice(0,70),r.status())});
await p.goto(L.BASE+'/c/'+tok);await p.waitForTimeout(5000);
console.log(await full(p));await L.btns(p);console.log(await p.title());console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('meta')].map(m=>[m.name||m.getAttribute('property'),m.content]).filter(x=>x[0]&&/robots|title/.test(x[0])))));
await L.shot(p,'Q73-ex','public-token');await b.close();})();
