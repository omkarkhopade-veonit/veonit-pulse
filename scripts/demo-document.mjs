import {createHash} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {readdirSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const [store,number,command]=process.argv.slice(2)
if(!['qa','demo'].includes(store)||!/^D5\d{8}$/.test(number)||process.env.NODE_ENV==='production')throw Error('Use demo or qa and a synthetic D5 number')
// Fixed printable one-page PDF. Neither the text nor the digest is caller supplied.
const content='BT /F1 15 Tf 40 700 Td (VEONIT - SYNTHETIC EDUCATION CERTIFICATE '+number+') Tj ET\n'
const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+content.length+' >>\nstream\n'+content+'endstream']
let body='%PDF-1.4\n',xref='xref\n0 6\n0000000000 65535 f \n'
objects.forEach((obj,i)=>{xref+=String(body.length).padStart(10,'0')+' 00000 n \n';body+=(i+1)+' 0 obj\n'+obj+'\nendobj\n'})
const pdf=Buffer.from(body+xref+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+body.length+'\n%%EOF\n')
const path=join(tmpdir(),number+'.pdf')
if(command==='create'){
 writeFileSync(path,pdf,{flag:'wx'})
 console.log(path)
}else if(command==='scan'){
 const root='.wrangler/'+(store==='qa'?'pulse-lifecycle':'pulse-demo')+'/v3/d1/miniflare-D1DatabaseObject/'
 const files=readdirSync(root).filter(f=>/^[a-f0-9]{64}\.sqlite$/.test(f))
 if(files.length!==1)throw Error('Expected one local fixture database')
 const db=new DatabaseSync(root+files[0])
 try{
 db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000')
 const result=db.prepare(`INSERT INTO document_scan_results SELECT j.job_id,j.version,j.object_key,j.sha256,'isolated-fixture',CURRENT_TIMESTAMP,'clean'
 FROM document_scan_jobs j JOIN employee_documents d ON j.document_id=d.id JOIN employees e ON e.id=d.owner
 JOIN document_categories c ON c.id=d.category JOIN pulse_demo_seed s ON s.version=1
 WHERE e.number=? AND e.email=? AND e.name='Diya Kulkarni' AND e.active AND c.name='Education certificate'
 AND d.status='quarantined' AND d.version=j.version AND d.object_key=j.object_key AND j.sha256=?
 AND d.version=(SELECT max(version) FROM employee_documents WHERE owner=d.owner AND category=d.category)
 AND NOT EXISTS(SELECT 1 FROM document_scan_results WHERE job_id=j.job_id)`).run(number,'diya.'+number.toLowerCase()+'@example.invalid',createHash('sha256').update(pdf).digest('hex'))
 if(result.changes!==1)throw Error('No eligible synthetic upload awaiting a result')
 console.log('Simulated result recorded. Independent HR review required.')
 }finally{db.close()}
}else throw Error('Use create or scan')
