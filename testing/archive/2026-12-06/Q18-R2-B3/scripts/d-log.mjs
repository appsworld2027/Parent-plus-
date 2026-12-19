export default async function(S,log,[who]){ log(JSON.stringify(S.pages[who||'owner'].page.__log,null,0).slice(0,3000)); }
