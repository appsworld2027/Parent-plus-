export default async function({page,L,log}){
  const t=await L.text(page,6000); log(t.replace(/\n+/g,' | ').slice(0,1800)); log('BTN '+(await L.btns(page)).join(' / ')); await L.cshot(page,'recon-parent');
  log('push api: '+await page.evaluate(()=>JSON.stringify({sw:'serviceWorker' in navigator,pm:'PushManager' in window,n:'Notification' in window&&Notification.permission})));
}
