const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q95-coach@example.test',4000);
await L.menu(p,'My Class Page');await p.waitForTimeout(9000);
const f=async(l,v)=>p.getByLabel(l,{exact:true}).fill(v);
await f('Activity','चित्रकला');await f('About your classes','बच्चों के लिए चित्रकला कक्षाएँ। आकार, रेखाएँ और रंग, कहानियों के साथ, कदम दर कदम। (काल्पनिक डेटा)');
await f('Age group','4 से 7 वर्ष');await f('Area or city','पुणे');await f('Price note','काल्पनिक ₹1500 प्रति माह');
await f('Link name','चित्रकला');await p.waitForTimeout(500);
console.log('DEVA SLUG ->',(await L.txt(p,3000)).split('\n').filter(l=>/link|address|hyphen|Link/i.test(l)).join(' || '));await L.shot(p,'page-devslug',true);
await f('Link name','chitrakala-q95');await f('Experience','10 वर्ष का अनुभव (काल्पनिक)');
await p.getByRole('button',{name:'Save draft'}).click();await p.waitForTimeout(4000);
console.log('AFTER SAVE:',(await L.txt(p,4500)).split('\n').filter(l=>/saved|Saved|error|Not saved|draft|Draft|fix/i.test(l)).join(' || '));await L.shot(p,'page-saved',true);
await p.getByRole('button',{name:'Share page by link'}).click();await p.waitForTimeout(5000);
console.log('AFTER SHARE:',(await L.txt(p,5500)).split('\n').filter(l=>/shared|Shared|http|\/c\/|error|publish/i.test(l)).join(' || '));await L.shot(p,'page-shared',true);
await b.close()})()
