const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q95-coach@example.test',3000);
await L.menu(p,'Quick start');
await p.getByLabel('Class name').fill('Unicode Art Class');await p.getByLabel('Start time today (24-hour)').fill('20:00');
await p.getByLabel('First names, one per line').fill(['आरव','சுபா','José Müller','Zoë 🎨','रामचंद्रन-वेंकटेश्वरन','Anna-Łukasz','O\'Brien <b>x</b>'].join('\n'));
await p.getByRole('button',{name:'Create my class'}).click();await p.waitForTimeout(6000);
console.log(await L.txt(p,1500));await L.shot(p,'qs-after',true);await b.close()})()
