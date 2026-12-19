import {launch} from './lib.mjs'; import {audit} from './audit.mjs';
const b=await launch(); const p=await (await b.newContext()).newPage(); await p.setContent('<html><body><img src="x.png"><button></button><a href="#" style="font-size:8px">x</a><div style="width:2000px">wide text</div></body></html>');
const r=await audit(p,'CONTROL-known-bad',[390,844]); console.log(JSON.stringify(r).slice(0,600)); await b.close();
