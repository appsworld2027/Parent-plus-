const L=require('./lib');
module.exports=(rows)=>{for(const r of rows){L.rec({persona:'Academy owner',phase:r.phase||'',...r});}};
