export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now());
 const page=S.coach2dev.page; await page.reload({waitUntil:'networkidle'}).catch(()=>{}); 
 // session is memory only: sign in again
 await page.getByLabel('Email address',{exact:true}).fill(L.emailFor('coach')).catch(()=>{});
 log('after reload (2nd device): '+(await L.text(page,300)).replace(/\n/g,' | '));
}
