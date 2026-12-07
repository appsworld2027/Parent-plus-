export default async function({page,L,log,q}){ log((await L.text(page,2500))); log(JSON.stringify(await L.buttons(page))); }
