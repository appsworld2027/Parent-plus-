import {PGlite} from '@electric-sql/pglite';
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,readdirSync,renameSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
// Disposable SQL/role fixture; never deployed and not an Auth/email simulation.
// Some 180 test files start from the same database. Building it takes far longer than opening a copy, so it is built once per state of its SQL files and PGlite, and kept in node_modules/.cache.
// Every call still answers a new database of its own, always opened from that copy, so the first and the last test see the same start.
const VERSION=JSON.parse(readFileSync('node_modules/@electric-sql/pglite/package.json','utf8')).version as string;
export async function supabaseDatabase(){
 const files=['tests/fixtures/supabase-base.sql',...readdirSync('supabase/migrations').filter(file=>file.endsWith('.sql')&&file<='202611160014_verified_parent_connections.sql').sort().map(file=>`supabase/migrations/${file}`)];
 const texts=files.map(file=>readFileSync(file,'utf8')),key=createHash('sha256').update(JSON.stringify([VERSION,files,texts])).digest('hex').slice(0,24);
 const dir='node_modules/.cache/parentplus-tests',copy=join(dir,`base-${key}.tar`);
 if(!existsSync(copy)){
  const first=new PGlite();for(const text of texts)await first.exec(text);
  const bytes=Buffer.from(await (await first.dumpDataDir('none')).arrayBuffer());await first.close();
  // Two test files may do this at once: each writes its own file, and the rename puts a whole one in place.
  mkdirSync(dir,{recursive:true});const own=`${copy}.${process.pid}.${Math.random().toString(36).slice(2)}`;writeFileSync(own,bytes);renameSync(own,copy);
 }
 const db=new PGlite({loadDataDir:new Blob([readFileSync(copy)])});await db.waitReady;
 return db;
}
