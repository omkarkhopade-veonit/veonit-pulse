import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash, randomUUID} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {SignJWT} from 'jose'

const origin = new URL(process.argv[2])
assert.equal(origin.hostname, '127.0.0.1')
assert.equal(origin.protocol, 'http:')
const base = origin.origin + '/api/v1/workforce/documents'
const key = (await readFile('.dev.vars','utf8')).match(/^PULSE_FIXTURE_KEY="([a-f0-9]{64})"$/m)[1]
async function identity(name){
  const token = await new SignJWT({email:name+'@example.invalid'}).setIssuer('pulse-local-fixture')
    .setAudience('loopback').setProtectedHeader({alg:'HS256'}).setExpirationTime('5m').sign(new TextEncoder().encode(key))
  return {connection:'close',cookie:'pulse_fixture='+token}
}
const employee = await identity('employee'), reviewer = await identity('admin'), outsider = await identity('leadership')
const label = 'Isolated scan fixture '+randomUUID()
const pdf = Buffer.from('%PDF-1.4\n'+label+'\n%%EOF')
const digest = createHash('sha256').update(pdf).digest('hex')
async function list(){return (await fetch(base,{headers:employee})).json()}
async function post(path,headers,body,contentType='application/json'){
  return fetch(base+path,{method:'POST',headers:{...headers,'content-type':contentType},body})
}
assert.equal((await post('/category',reviewer,JSON.stringify({name:label}))).status,201)
const category = (await list()).categories.find(row=>row.name===label).id
async function upload(){
  assert.equal((await post('/upload/'+category,employee,pdf,'application/pdf')).status,201)
  const doc=(await list()).documents.find(row=>row.category===label)
  assert(Number.isSafeInteger(doc.id))
  return doc.id
}
const id=await upload()
const download=headers=>fetch(base+'/'+id+'/download',{headers})
const release=headers=>post('/'+id+'/release',headers,'{}')
assert.equal((await release(reviewer)).status,404)
assert.equal((await download(employee)).status,404)
// Restrict fixture ingestion to this invocation's category, bytes, owner and job.
const sql=`INSERT INTO document_scan_results SELECT j.job_id,j.version,j.object_key,j.sha256,'isolated-fixture',CURRENT_TIMESTAMP,'clean'
 FROM document_scan_jobs j JOIN employee_documents d ON d.id=j.document_id JOIN document_categories c ON c.id=d.category
 WHERE d.id=${id} AND d.owner=2 AND c.name='${label}' AND j.sha256='${digest}'`
execFileSync(process.execPath,['node_modules/wrangler/bin/wrangler.js','d1','execute','DB','--local','--command',sql],{stdio:'pipe'})
assert.equal((await download(employee)).status,404)
assert.equal((await release(employee)).status,404)
assert.equal((await release(outsider)).status,404)
assert.equal((await release(reviewer)).status,200)
assert.equal((await release(reviewer)).status,404)
assert.equal((await download(outsider)).status,404)
const response=await download(employee)
assert.equal(response.status,200)
assert.deepEqual(Buffer.from(await response.arrayBuffer()),pdf)
const lookup=execFileSync(process.execPath,['node_modules/wrangler/bin/wrangler.js','d1','execute','DB','--local','--json','--command',
  `SELECT j.object_key FROM document_scan_jobs j JOIN employee_documents d ON d.id=j.document_id JOIN document_categories c ON c.id=d.category WHERE d.id=${id} AND c.name='${label}' AND j.sha256='${digest}'`],{encoding:'utf8'})
const objectKey=JSON.parse(lookup)[0].results[0].object_key
assert.match(objectKey,/^[a-f0-9-]{36}$/)
function replaceBytes(bytes){
  execFileSync(process.execPath,['node_modules/wrangler/bin/wrangler.js','r2','object','put','pulse-local-private-documents/'+objectKey,'--local','--pipe'],{input:bytes,stdio:['pipe','pipe','pipe']})
}
try{
  replaceBytes(Buffer.from('Altered synthetic fixture'))
  assert.equal((await download(employee)).status,404)
}finally{replaceBytes(pdf)}
assert.deepEqual(Buffer.from(await (await download(employee)).arrayBuffer()),pdf)
const report=await (await fetch(origin.origin+'/api/v1/workforce/administration',{headers:reviewer})).json()
assert(report.audit.some(event=>event.event==='document.verified'&&event.subject==='DEMO-002'))
await upload()
assert.equal((await download(employee)).status,404)
console.log('Passed isolated fixture release, owner download, denials, replay and supersession on local D1/R2')
