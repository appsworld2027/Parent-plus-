const L=require('./lib');(async()=>{const {b,c,p}=await L.ctx(1280,900,{acceptDownloads:true});await L.login(p,'qa-q95-coach@example.test',4000);
await L.menu(p,'Settings and account');await p.getByText('Made for you to share',{exact:true}).first().click();await p.waitForTimeout(8000);
const fs=L.fs;
async function dl(name){const dls=[];const h=d=>dls.push(d);p.on('download',h);const before=(await L.txt(p,8000));await p.getByRole('button',{name}).click();await p.waitForTimeout(5000);p.off('download',h);
 const after=await L.txt(p,8000);const diff=after.split('\n').filter(l=>!before.split('\n').includes(l));
 let info='no download';if(dls.length){const f=L.EV+'dl-'+name.replace(/\W+/g,'_')+'-'+dls[0].suggestedFilename();await dls[0].saveAs(f);const sz=fs.statSync(f).size;info='DOWNLOAD '+dls[0].suggestedFilename()+' bytes='+sz;}
 console.log(name,'=>',info,'| new text:',diff.join(' / ').slice(0,500));}
for(const n of ['Download Programme brochure','Download Parent welcome kit','Download Visiting card','Download WhatsApp picture','Download QR code','Download Group welcome','Download Class announcement','Download WhatsApp Status','Download Group icon'])await dl(n);
await L.shot(p,'share-after-dl',true);await b.close()})()
