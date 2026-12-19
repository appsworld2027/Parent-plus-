import fs from 'node:fs';
export default async function({L,log,newCtx}){
  const big=JSON.parse(fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/big.json','utf8')); const c=big.coach||big; const {browser,ctx,page}=await newCtx({size:[390,844]}); page.setDefaultTimeout(60000);
  const cdp=await ctx.newCDPSession(page); await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1.6e6/8,uploadThroughput:0.75e6/8});
  const load0=fs.readFileSync('/proc/loadavg','utf8').split(' ')[0]; let t0=Date.now();
  await L.signInPw(page,c.email,c.password,'coach'); log('sign-in to Today (Fast 3G): '+(Date.now()-t0)+' ms; load '+load0);
  t0=Date.now(); await page.getByRole('button',{name:/^Menu/}).first().click(); await page.waitForTimeout(400); await page.getByText('Listing',{exact:true}).first().click(); await page.getByText('Provider listing',{exact:true}).waitFor(); log('Listing open (unverified big coach, no form): '+(Date.now()-t0)+' ms');
  await L.shot(page,'provider-listing-publish-X-051','01-big-academy-listing');
  t0=Date.now(); await page.getByRole('button',{name:/^Menu/}).first().click(); await page.waitForTimeout(400); await page.getByText('Profile and verification',{exact:true}).first().click(); await page.getByLabel('Full name',{exact:true}).waitFor(); log('Profile open: '+(Date.now()-t0)+' ms'); await L.shot(page,'provider-profile-verification-X-042','01-big-academy-profile');
  t0=Date.now(); await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.getByRole('button',{name:'Batches',exact:true}).first().click(); await page.getByRole('button',{name:'Open batch Q44 Big Batch 08',exact:true}).waitFor(); log('Batches list: '+(Date.now()-t0)+' ms'); t0=Date.now(); await page.getByRole('button',{name:'Open batch Q44 Big Batch 08',exact:true}).click(); await page.getByRole('button',{name:'Add a trial request',exact:true}).waitFor(); log('Batch 08 trial card ready: '+(Date.now()-t0)+' ms; text: '+(await L.text(page,20000)).split('Trial requests')[1]?.slice(0,140).replace(/\n+/g,' | '));
  await page.getByText('Trial requests',{exact:true}).first().scrollIntoViewIfNeeded(); await L.shot(page,'coach-plus-trial-waitlist-X-025','01-big-academy-trial-card'); await L.shot(page,'trial-requests-X-029','01-big-academy-trial-card');
  log('load after '+fs.readFileSync('/proc/loadavg','utf8').split(' ')[0]); await browser.close();
}
