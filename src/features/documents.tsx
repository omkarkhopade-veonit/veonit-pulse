import {Reference} from './reference'
import {RecordQueue} from './record-queue'
import {useState,useEffect,useRef} from 'react'
type Data={required:{category:number;name:string;status:string}[];categories:{id:number;name:string}[];documents:{id:number;category:string;owner:number;version:number;bytes:number;status:string;note:string|null}[];reviewer:boolean}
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
 const uploadKey=useRef(crypto.randomUUID())
 const base='/api/v1/workforce/documents'
 useEffect(()=>{const c=new AbortController();fetch(base+'?summary=1',{signal:c.signal}).then(async r=>{if(!r.ok)throw Error();setData(await r.json())}).catch(()=>{if(!c.signal.aborted)setMessage('Documents unavailable')});return ()=>c.abort()},[revision])
 async function save(path:string,body:BodyInit,type:string){try{const r=await fetch(base+path,{method:'POST',headers:{'content-type':type,...(body instanceof File?{'Idempotency-Key':uploadKey.current}:{})},body});if(!r.ok)throw Error((await r.json()).error);setMessage('Saved');refresh(v=>v+1);window.dispatchEvent(new Event('pulse-data-change'))}catch(error){setMessage(error instanceof Error?error.message:'Document operation failed')}}
 return <section id="documents" className="panel mt-5"><h2>Private documents</h2><p role="status">{message||(!data?'Loading documents?':'')}</p>{admin&&<form onSubmit={e=>{e.preventDefault();void save('/category',JSON.stringify({name:new FormData(e.currentTarget).get('name')}),'application/json')}}><label>Document category name<input name="name" required/></label><button>Add category</button></form>}
 {data&&<>{admin&&data.reviewer&&<details><summary>Private storage inspection</summary>
 <RecordQueue<{id:number;employee:string;category:string;bytes:number}> title="Unfinished uploads" endpoint={base+'/unfinished'} revision={revision}
 render={row=><p>{row.employee} / {row.category} / {row.bytes} bytes <button onClick={()=>void save('/recover/'+row.id,'{}','application/json')}>Recover to quarantine</button></p>}/>
 <button disabled={!!storage&&!storage.cursor&&!storage.moreRecords} onClick={()=>void checkStorage()}>Inspect next storage page</button>
 {storage&&<p role="status">{storage.untracked} untracked objects on this page · {storage.pending} unfinished uploads overall · Missing document IDs: {storage.missing.join(', ')||'none on this page'}</p>}</details>}{admin&&<form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void save('/required',JSON.stringify({employeeId:Number(f.get('owner')),category:Number(f.get('category'))}),'application/json')}}><Reference name="owner" kind="employee" label="Document owner" required/><label>Required category<select required name="category">{data.categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><button>Request document</button></form>}
 {data.required.length>0&&<div><h3>My document requirements</h3>{data.required.map(r=><p key={r.category}>{r.name}: {r.status}</p>)}</div>}<form onChange={()=>{uploadKey.current=crypto.randomUUID()}} onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget),file=f.get('file');if(file instanceof File)void save('/upload/'+f.get('category'),file,'application/pdf')}}><label>Upload category<select name="category" required>{data.categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Synthetic PDF (1 MiB maximum)<input type="file" name="file" accept="application/pdf" required/></label><button>Upload to quarantine</button></form>
 <RecordQueue<Data['documents'][number] & {employee:string}> endpoint={base+'/records'} title="Document records" revision={revision} render={d=><article key={d.id}><strong>{d.employee} / {d.category} · Version {d.version}</strong><p>{d.status} · {d.bytes} bytes</p><p>{d.note}</p>{d.status==='verified'&&<a href={base+'/'+d.id+'/download'}>Download</a>}{data.reviewer&&personId!==d.owner&&d.status==='pending_review'&&<button onClick={()=>void save('/'+d.id+'/release','{}','application/json')}>Approve release</button>}{data.reviewer&&personId!==d.owner&&['quarantined','scan_pending','pending_review','scan_failed','threat_detected'].includes(d.status)&&<form onSubmit={e=>{e.preventDefault();void save('/'+d.id+'/correction',JSON.stringify({note:new FormData(e.currentTarget).get('note')}),'application/json')}}><label>Correction instructions<input name="note" required/></label><button>Request correction</button></form>}</article>}/></>}</section>
}
