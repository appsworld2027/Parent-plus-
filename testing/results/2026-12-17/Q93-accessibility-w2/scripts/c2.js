const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',9000);
await p.evaluate(require('fs').readFileSync('/tmp/claude-0/s/934626150196/scratchpad/qa-wt/node_modules/axe-core/axe.min.js','utf8'));
const r=await p.evaluate(async()=>{const r=await axe.run(document,{runOnly:['color-contrast']});return r.incomplete.flatMap(v=>v.nodes.map(n=>({t:(n.html||'').slice(0,110),m:(n.any[0]&&n.any[0].message||'').slice(0,120)})))});console.log(JSON.stringify(r,null,1));
// manual: fg/bg ratio of all text nodes with computed colors, flag <4.5 where bg resolvable
const bad=await p.evaluate(()=>{function lum(c){const a=c.map(v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)});return .2126*a[0]+.7152*a[1]+.0722*a[2]}
function parse(s){const m=s.match(/rgba?\(([^)]+)\)/);if(!m)return null;const p=m[1].split(',').map(Number);return{r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1}}
function bg(e){let n=e;while(n){const c=parse(getComputedStyle(n).backgroundColor);if(c&&c.a>0.95)return c;n=n.parentElement}return {r:11,g:20,b:28,a:1}}
const out=[];for(const e of document.querySelectorAll('*')){if(!e.childNodes.length||![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;const r=e.getBoundingClientRect();if(r.width===0)continue;const f=parse(getComputedStyle(e).color);if(!f)continue;const b=bg(e);const l1=lum([f.r,f.g,f.b]),l2=lum([b.r,b.g,b.b]);const cr=(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);const fs=parseFloat(getComputedStyle(e).fontSize);if(cr<4.5)out.push(cr.toFixed(2)+' fs='+fs+' '+(e.innerText||'').slice(0,30).replace(/\n/g,' '))}return out});console.log('manual<4.5:',bad);
await b.close()})()
