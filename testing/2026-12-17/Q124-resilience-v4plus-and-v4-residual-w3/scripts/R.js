const L=require('./lib');const fs=require('fs');
const CNT=L.path.join(L.OUT,'scripts','.cnt');
exports.R=(o)=>{let n=fs.existsSync(CNT)?+fs.readFileSync(CNT,'utf8'):0;n++;fs.writeFileSync(CNT,String(n));
 const id='Q124-'+String(n).padStart(2,'0');L.rec({row_id:id,persona:'Home tutor',...o});return id;};
