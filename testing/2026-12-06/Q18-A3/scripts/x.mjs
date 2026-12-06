// generic exploration: node x.mjs '<js body using page>'
import * as L from './lib.mjs';
const {browser,page,ctx}=await L.open({size:(process.env.SIZE||'390x844').split('x').map(Number), extraArgs: process.env.WAV? ['--use-file-for-fake-audio-capture='+process.env.WAV+'%noloop']: []});
await L.signIn(page);
const V=await import('./voice.mjs'); const fn=new Function('page','L','ctx','V', `return (async()=>{${process.argv[2]}})()`);
try { await fn(page,L,ctx,V); } catch(e){ console.log('ERR',e.message.split('\n')[0]); await L.shot(page,'explore','err'); console.log(await L.text(page,1500)); }
L.dump('x'); await browser.close();
