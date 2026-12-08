export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.big.page;
 const names=await page.getByRole('button',{name:/^Offer make-up to /}).evaluateAll(es=>es.map(e=>e.getAttribute('aria-label')||e.innerText)); const ds=names.map(n=>(n.match(/for (\d{4}-\d\d-\d\d)/)||[])[1]).filter(Boolean).sort();
 log('candidate buttons: '+names.length+' ; dates '+ds[0]+' .. '+ds[ds.length-1]); log('distinct dates: '+[...new Set(ds)].join(','));
 const note=await page.getByText(/Showing the newest/).count(); log('limit note shown: '+note);
 const cut=new Date(Date.now()-45*86400e3+5.5*3600e3).toISOString().slice(0,10); log('45-day cutoff (IST date) '+cut+' ; earliest listed >= cutoff: '+(ds[0]>=cut));
 await page.getByText('Make-up classes',{exact:true}).first().scrollIntoViewIfNeeded(); await H.shots(page,['makeup-classes-SC-010'],'02-big-batch02-window');
}
