const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q95-coach@example.test',12000);
const t=await L.txt(p,3500);console.log(t.replace(/\n/g,' | '));await L.shot(p,'today-hi-class',true);
const dev=await p.evaluate(()=>{const re=/[\u0900-\u097F]/;return [...document.querySelectorAll('*')].filter(e=>e.children.length===0&&re.test(e.innerText||'')).map(e=>e.innerText.slice(0,60))});console.log('DEVANAGARI nodes:',dev);
await b.close()})()
