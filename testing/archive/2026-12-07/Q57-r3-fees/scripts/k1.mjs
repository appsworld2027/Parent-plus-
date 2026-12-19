export default async function({page,L,log}){
  const p=page; await L.openInv(p,'Aarav Test'); await p.getByRole('button',{name:'View receipt',exact:true}).first().click().catch(()=>{}); await p.waitForTimeout(1500);
  const res=[]; for(const [w,h] of [[320,640],[390,844],[768,1024],[1440,900]]){ await p.setViewportSize({width:w,height:h}); await p.waitForTimeout(1200); const s=await L.hscroll(p); log(`width ${w}: scrollWidth=${s.sw} innerWidth=${s.iw} hscroll=${s.sw>s.iw}`); await L.shot(p,'fee-receipts-X-018','w'+w); }
  await p.setViewportSize({width:195,height:422}); await p.waitForTimeout(1200); const z=await L.hscroll(p); log(`200% zoom (195x422): sw=${z.sw} iw=${z.iw}`); await L.shot(p,'fee-receipts-X-017','01-195x422'); await p.evaluate(()=>window.scrollTo(0,500)); await L.shot(p,'fee-receipts-X-017','02-195x422-scrolled');
  await p.setViewportSize({width:390,height:844}); await p.waitForTimeout(800);
  const ax=await L.axeRun(p); log('AXE invoice+receipt: '+JSON.stringify(ax)); 
  await L.openFees(p); const ax2=await L.axeRun(p); log('AXE fees list: '+JSON.stringify(ax2));
  await L.openInv(p,'Aarav Test'); await p.evaluate(()=>{document.activeElement&&document.activeElement.blur(); window.scrollTo(0,0);}); const tb=await L.tabs(p,16); log('TAB ORDER invoice: '+JSON.stringify(tb)); await L.shot(p,'fee-receipts-X-015','01-tab-focus');
}
