import * as H from './h2.mjs';
export default async function({coach:page,L,log,q}){ log((await H.text(page,1500)).replace(/\n/g,' | ')); log(JSON.stringify((await H.btns(page)).slice(0,20))); }
