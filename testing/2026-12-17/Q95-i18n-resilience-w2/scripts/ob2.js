const L=require('./lib');(async()=>{const {b,p}=await L.ctx();
await p.goto(L.BASE,{waitUntil:'networkidle'});await p.getByLabel('Email address').fill('qa-q95-coach@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();await p.waitForTimeout(5000);
await p.getByLabel('Your name').fill('प्रिया शर्मा');
await p.getByText('F',{exact:true}).first().click();
await p.getByText('Drawing',{exact:true}).first().click();
await p.getByLabel('Academy name').fill('रंग कला केंद्र');
await p.getByLabel('Class name').fill('चित्रकला कक्षा');
await p.getByLabel('Batch name').fill('शनिवार बैच');
await p.getByRole('button',{name:'Create my workspace'}).click();await p.waitForTimeout(6000);
console.log(await L.txt(p,1500));await p.screenshot({path:L.EV+'ob-after.png'});await b.close()})()
