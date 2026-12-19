import {webkit,firefox} from '/tmp/claude-0/s/934626150196/scratchpad/qa-wt/node_modules/playwright/index.mjs';
for(const [n,b] of [['webkit',webkit],['firefox',firefox]]){try{const x=await b.launch();console.log(n,'LAUNCHED');await x.close();}catch(e){console.log(n,'FAIL',e.message.split('\n')[0].slice(0,140));}}
