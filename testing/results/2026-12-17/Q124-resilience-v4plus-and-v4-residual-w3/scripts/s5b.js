const L=require('./lib');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q124-coach@example.test');
console.log(await L.body(p));await L.shot(p,'s5b','after');console.log(JSON.stringify(w));await b.close();})();
