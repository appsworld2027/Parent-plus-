export default async function({coach,log}){ log('ping '+coach.url()); log((await coach.evaluate(()=>document.body.innerText)).slice(0,300).replace(/\n/g,' | ')); }
