const L=require('./lib');
(async()=>{const b=await L.launch();const p=await (await L.ctx(b)).newPage();const w=L.watch(p);
await p.goto(L.BASE+'/');await p.getByRole('textbox',{name:'Email address'}).fill('qa-q123-coach1@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();
await p.getByRole('button',{name:'Next'}).waitFor({timeout:40000});await p.waitForTimeout(1000);
const bd=async t=>console.log(t,(await L.body(p)).slice(0,900));
// empty next
await p.getByRole('button',{name:'Next'}).click();await p.waitForTimeout(800);await bd('ONB1-empty');await L.shot(p,'Q123-FS-11','onb1-empty-next');
await p.getByText('I am a teacher',{exact:true}).click();await p.getByLabel('Your name',{exact:true}).fill('Q123 Coach New');await p.getByText('F',{exact:true}).click();await p.getByText('Drawing',{exact:true}).click();
await p.getByRole('button',{name:'Next'}).click();await p.waitForTimeout(1500);await bd('ONB2');await L.shot(p,'Q123-FS-13','onb2-academy');
console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('input,button,select,textarea')].filter(e=>e.offsetParent).map(e=>{const r=e.getBoundingClientRect();return (e.getAttribute('aria-label')||e.placeholder||e.innerText||'').slice(0,28)+':'+Math.round(r.width)+'x'+Math.round(r.height)}))));
await p.getByRole('button',{name:'Next'}).click();await p.waitForTimeout(1500);await bd('ONB3');await L.shot(p,'Q123-FS-14','onb3-classes');
await p.getByRole('button',{name:'Finish'}).click();await p.waitForTimeout(1500);await bd('ONB3-empty-finish');await L.shot(p,'Q123-FS-14b','onb3-empty-finish');
await p.getByText('Add students',{exact:true}).click();let t0=Date.now();await p.getByRole('button',{name:'Finish'}).click();await p.waitForTimeout(800);await bd('busy');
await p.getByRole('tab',{name:/Today/}).waitFor({timeout:60000}).catch(()=>console.log('no Today tab'));console.log('today ms',Date.now()-t0);await p.waitForTimeout(3500);await bd('TODAY');await L.shot(p,'Q123-FS-16','first-today');
console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('input,button,a[href],[role=tab]')].filter(e=>e.offsetParent).map(e=>{const r=e.getBoundingClientRect();return (e.getAttribute('aria-label')||e.placeholder||e.innerText||'').slice(0,28).replace(/\n/g,' ')+':'+Math.round(r.width)+'x'+Math.round(r.height)}))));
console.log(JSON.stringify(w));await b.close()})();
