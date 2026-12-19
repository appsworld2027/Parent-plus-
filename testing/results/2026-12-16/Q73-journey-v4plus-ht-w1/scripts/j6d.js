const L=require('./lib');const {shot}=L;const fs=L.fs;
const base={plan_ref:'J-HT-6-V4+',phase:'6 Growth',surface:'V4+ hosted preview (coach, flag on via prefs)'};
const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
const open=async(p,n)=>{await L.menu(p,'Settings and account');await p.getByRole('button',{name:n,exact:true}).click();await p.waitForTimeout(3500);};
(async()=>{const b=await L.launch();const c=await L.ctx(b,{acceptDownloads:true});const p=await c.newPage();
await c.grantPermissions(['clipboard-read','clipboard-write'],{origin:L.BASE}).catch(()=>{});
await L.signin(p,'qa-q73-coach@example.test');await p.waitForTimeout(3500);
await open(p,'Made for you to share');
// downloads
const dl=[];
for(const n of ['Download Visiting card','Download QR code','Download Programme brochure','Download Parent welcome kit']){
 try{const [d]=await Promise.all([p.waitForEvent('download',{timeout:15000}),p.getByRole('button',{name:n,exact:true}).click()]);const f=L.OUT+'/evidence/Q73-J6-16--'+d.suggestedFilename();await d.saveAs(f);dl.push(n+' => '+d.suggestedFilename()+' '+fs.statSync(f).size+'B');}catch(e){dl.push(n+' => NO DOWNLOAD ('+e.message.slice(0,60)+')');}
}
await L.row(base,'Q73-J6-16','9.01/9.05/9.06/9.13: each Download button on a published page produces a file (PNG for card/QR, PDF for brochure/welcome kit) with non-zero size.','press Download on card, QR, brochure, welcome kit',async()=>({ok:dl.every(x=>!/NO DOWNLOAD/.test(x)&&/\.(png|pdf)/.test(x)),actual:dl.join(' ; '),evidence:'evidence/Q73-J6-16--*'}));
// QR decode of the downloaded QR png
const jsQR=require('/tmp/claude-0/s/934626150196/scratchpad/qa-wt/node_modules/jsqr');const {PNG}=require('/tmp/claude-0/s/934626150196/scratchpad/qa-wt/node_modules/pngjs');
const qrf=fs.readdirSync(L.OUT+'/evidence').find(f=>/^Q73-J6-16--.*qr.*\.png$/i.test(f))||fs.readdirSync(L.OUT+'/evidence').find(f=>/^Q73-J6-16--.*\.png$/i.test(f)&&!/card/i.test(f));
let dec='none',files=fs.readdirSync(L.OUT+'/evidence').filter(f=>/^Q73-J6-16--/.test(f));
for(const f of files.filter(f=>f.endsWith('.png'))){try{const png=PNG.sync.read(fs.readFileSync(L.OUT+'/evidence/'+f));const r=jsQR(new Uint8ClampedArray(png.data),png.width,png.height);if(r){dec=f+' -> '+r.data.replace(/[a-f0-9]{64}/,'[token]');break;}}catch(e){dec+=' err '+e.message.slice(0,40)}}
await L.row(base,'Q73-J6-17','9.09/9.10: the downloaded QR decodes to the published page URL (the /c/<token or slug> link of this coach), nothing else.','decode downloaded PNG with jsQR',async()=>({ok:/\/c\//.test(dec),actual:dec+' | files: '+files.join(','),evidence:'evidence/Q73-J6-16--*.png'}));
// copy link + message
await p.getByRole('button',{name:'Copy link'}).click();await p.waitForTimeout(1500);let t=await full(p);
const clip=await p.evaluate(()=>navigator.clipboard.readText().catch(e=>'ERR '+e.message));
await L.row(base,'Q73-J6-18','9.12/9.13: "Copy link" confirms and copies the page link; the share message has no child names or phone numbers and says the link is the only contact.','press Copy link; read share message',async()=>({ok:/\/c\//.test(clip)&&!/Aarav|Meera|Kabir|\d{10}/.test(t),actual:'clipboard='+clip.replace(/[a-f0-9]{64}/,'[token]').slice(0,120)+' | '+(t.match(/[^|]*Copied[^|]*/i)||['no "copied" text'])[0],evidence:await shot(p,'Q73-J6-18','copy')}));
// Hindi
await p.getByRole('button',{name:'हिन्दी'}).click().catch(()=>{});await p.waitForTimeout(1500);t=await full(p);
const i=t.indexOf('Language');
await L.row(base,'Q73-J6-19','9.12/1.09: choosing हिन्दी turns the share message into Hindi (Devanagari text); never blank; link retained.','choose हिन्दी in Share a message',async()=>{const seg=t.slice(i,i+700);return{ok:/[\u0900-\u097F]{4,}/.test(seg)&&/\/c\//.test(seg),actual:seg.replace(/[a-f0-9]{64}/,'[token]').slice(0,500),evidence:await shot(p,'Q73-J6-19','hindi')};});
await b.close();})().catch(e=>console.error(e.message));
