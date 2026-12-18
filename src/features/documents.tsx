import {Status} from './flow'
import {dateText} from './format'
import {Reference} from './reference'
import {RecordQueue} from './record-queue'
import {useState,useEffect,useRef} from 'react'
type Data={required:{category:number;name:string;created_at:string|null;note:string|null;status:string}[];categories:{id:number;name:string}[];documents:{id:number;category:string;owner:number;version:number;bytes:number;status:string;note:string|null}[];reviewer:boolean}
export function Documents({admin,personId}:{admin:boolean;personId:number}){
 const [data,setData]=useState<Data>(),[message,setMessage]=useState(''),[revision,refresh]=useState(0)
 const [storage,setStorage]=useState<{untracked:number;pending:number;missing:number[];cursor:string|null;afterId:number;moreRecords:boolean}>()
 async function checkStorage(){
   try{
     const r=await fetch(base+'/storage-check',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({cursor:storage?.cursor,afterId:storage?.afterId??0})})
     if(!r.ok)throw Error()
     setStorage(await r.json())
   }catch{setMessage('Storage inspection unavailable')}
 }
 const [file,select]=useState<File>(),[busy,setBusy]=useState(false),[category,pick]=useState('')
 const input=useRef<HTMLInputElement>(null)
 function choose(f?:File){
   uploadKey.current=crypto.randomUUID()
   if(f&&(f.type!=='application/pdf'||f.size>1048576||!f.size)){select(undefined);setMessage('Select a non-empty PDF of at most 1 MiB.');if(input.current)input.current.value='';return}
   select(f);setMessage('')
   if(!f&&input.current)input.current.value=''
 }
 const local=import.meta.env.DEV&&location.hostname==='127.0.0.1'
 const uploadKey=useRef(crypto.randomUUID())
 const base='/api/v1/workforce/documents'
 useEffect(()=>{const c=new AbortController();fetch(base+'?summary=1',{signal:c.signal}).then(async r=>{if(!r.ok)throw Error();setData(await r.json())}).catch(()=>{if(!c.signal.aborted)setMessage('Documents unavailable')});return ()=>c.abort()},[revision])
 async function save(path:string,body:BodyInit,type:string){if(busy)return;setBusy(true);try{const r=await fetch(base+path,{method:'POST',headers:{'content-type':type,...(body instanceof File?{'Idempotency-Key':uploadKey.current}:{})},body});if(!r.ok)throw Error((await r.json()).error);if(body instanceof File){choose();setMessage('Document submitted. Security check in progress.')}else setMessage('Saved');refresh(v=>v+1);window.dispatchEvent(new Event('pulse-data-change'))}catch(error){setMessage(error instanceof Error?error.message:'Document operation failed')}finally{setBusy(false)}}
 return <section id="documents" className="panel mt-5"><h2>{admin?"Document review":"Required Documents"}</h2>{import.meta.env.DEV&&<p className="guide">Local demonstration · Use synthetic PDFs only. Security results are simulated for designated test files.</p>}<p role="status">{message||(!data?'Loading documents…':'')}</p>{admin&&<form onSubmit={e=>{e.preventDefault();void save('/category',JSON.stringify({name:new FormData(e.currentTarget).get('name')}),'application/json')}}><label>Document category name<input name="name" required/></label><button>Add category</button></form>}
 {data&&<>{admin&&data.reviewer&&<details><summary>Private storage inspection</summary>
 <RecordQueue<{id:number;employee:string;category:string;bytes:number}> title="Unfinished uploads" endpoint={base+'/unfinished'} revision={revision}
 render={row=><p>{row.employee} / {row.category} / {row.bytes} bytes <button onClick={()=>void save('/recover/'+row.id,'{}','application/json')}>Retry security check</button></p>}/>
 <button disabled={!!storage&&!storage.cursor&&!storage.moreRecords} onClick={()=>void checkStorage()}>Inspect next storage page</button>
 {storage&&<p role="status">{storage.untracked} untracked objects on this page · {storage.pending} unfinished uploads overall · Missing files on this page · {storage.missing.length}</p>}</details>}{admin&&<form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void save('/required',JSON.stringify({employeeId:Number(f.get('owner')),category:Number(f.get('category'))}),'application/json')}}><Reference name="owner" kind="employee" label="Document owner" required/><label>Required category<select required name="category">{data.categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><button className="retry">Request document</button></form>}

 {!admin&&<>{data.required.length?<><p>{data.required.filter(r=>r.status==='verified').length} of {data.required.length} verified</p>
 {data.required.map(r=><div key={r.category} className="spread entry"><div><strong>{r.name}</strong>{r.created_at&&<p>Submitted {dateText(r.created_at)}</p>}{r.note&&<p>{r.note}</p>}</div><Status value={r.status}/>
 {local&&['missing','correction'].includes(r.status)&&<button onClick={()=>{choose();pick(String(r.category));input.current?.focus()}}>{r.status==='missing'?'Upload':'Resubmit'}</button>}</div>)}</>:<p>No required documents assigned.</p>}</>}
 {local&&!admin&&data.categories.length>0&&<form className="stack" onSubmit={e=>{e.preventDefault();if(file)void save('/upload/'+category,file,'application/pdf')}}>
 <label>Upload category<select name="category" disabled={busy} required value={category} onChange={e=>{pick(e.target.value);choose()}}><option value="">Choose document type</option>{data.categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
 <label className="dropzone" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(!busy){if(input.current)input.current.value='';choose(e.dataTransfer.files[0])}}}>
 <strong>PDF document · Maximum 1 MiB</strong>Drop a file here or select a file<input ref={input} type="file" disabled={busy} accept="application/pdf" onChange={e=>choose(e.target.files?.[0])}/></label>
 <div className="spread">{file&&<span>{file.name} · {file.size} bytes <button disabled={busy} type="button" onClick={()=>choose()}>Remove file</button></span>}<button className="retry" disabled={!file||!category||busy}>{busy?'Submitting…':'Submit Document'}</button></div></form>}
 <RecordQueue<Data['documents'][number] & {employee:string;number:string;queue_date:string}> endpoint={base+'/records'} title="Document History" initialSearch={new URLSearchParams(location.search).get('search')??''} initialSort="newest" columns={['Document','Submitted','Version','Status','Actions']} revision={revision} render={d=><tr key={d.id}><td data-field="Document"><strong>{d.category}</strong><p>{d.employee} · {d.number}</p></td><td data-field="Submitted">{dateText(d.queue_date)}</td><td data-field="Version">v{d.version}</td><td data-field="Status"><Status value={d.status}/><p>{d.note}</p></td><td data-field="Actions">
 {local&&d.status==='verified'&&<a href={base+'/'+d.id+'/download'}>Download</a>}
 {local&&data.reviewer&&personId!==d.owner&&d.status==='pending_review'&&<button className="approve" disabled={busy} onClick={()=>void save('/'+d.id+'/release','{}','application/json')}>Verify document</button>}
 {data.reviewer&&personId!==d.owner&&['quarantined','scan_pending','pending_review','scan_failed','threat_detected'].includes(d.status)&&<form onSubmit={e=>{e.preventDefault();void save('/'+d.id+'/correction',JSON.stringify({note:new FormData(e.currentTarget).get('note')}),'application/json')}}><label>Correction instructions<input name="note" required maxLength={400}/></label><button className="danger" disabled={busy}>Request correction</button></form>}</td></tr>}/></>}</section>
}
