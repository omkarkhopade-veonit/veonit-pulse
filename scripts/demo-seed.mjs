import {execFileSync} from 'node:child_process'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
if(process.argv.length!==2||process.env.NODE_ENV==='production')throw Error('Use npm run demo:seed in local development only')
const root=process.env.PULSE_LIFECYCLE==='1'?'.wrangler/pulse-lifecycle':'.wrangler/pulse-demo'
execFileSync(process.execPath,['node_modules/wrangler/bin/wrangler.js','d1','migrations','apply','DB','--local','--persist-to',root],{stdio:['ignore','inherit','inherit']})
const dir=join(root,'v3/d1/miniflare-D1DatabaseObject')
const files=readdirSync(dir).filter(n=>/^[a-f0-9]{64}\.sqlite$/.test(n))
if(files.length!==1)throw Error('Expected one isolated demo database')
const db=new DatabaseSync(join(dir,files[0]),{readOnly:false})
try{
 db.exec('PRAGMA foreign_keys=ON; BEGIN IMMEDIATE')
 if(!db.prepare("SELECT 1 FROM sqlite_master WHERE name='pulse_demo_seed'").get()){
  if(db.prepare('SELECT count(*) n FROM employees').get().n)throw Error('Destination already contains unrelated records')
  db.exec(readFileSync('db/demo.sql','utf8'))
  db.exec('CREATE TABLE pulse_demo_seed(version INTEGER PRIMARY KEY); INSERT INTO pulse_demo_seed VALUES(1)')
 }
 if(db.prepare('PRAGMA foreign_key_check').get())throw Error('Invalid demo references')
 db.exec('COMMIT')
 console.log(db.prepare('SELECT allocation,count(*) employees FROM workforce_directory WHERE active GROUP BY allocation').all())
}finally{db.close()}
