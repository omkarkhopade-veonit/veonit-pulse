import {TimeReport} from './time-report'
import {RecordQueue} from './record-queue'
import {useEffect,useState} from 'react'
type Report={
 locations:{id:number;name:string}[]
 audit:{id:number;createdAt:string;event:string;actor:string;subject:string}[]
 leave:{period:string;state:string;kind:string;days:number}[]
 time:{week:string;state:string;sheets:number;minutes:number}[]
}
export function Administration(){
 const [data,setData]=useState<Report>(),[name,setName]=useState(''),[message,setMessage]=useState(''),[revision,refresh]=useState(0)
 const [master,setMaster]=useState('departments')
 const [selected,select]=useState<{id:number;name:string;archived:number}|null>(null)
 const [year,setYear]=useState('')
 const url='/api/v1/workforce/administration'
 useEffect(()=>{const c=new AbortController();fetch(url,{signal:c.signal}).then(async r=>{if(!r.ok)throw Error();setData(await r.json())}).catch(()=>{if(!c.signal.aborted)setMessage('Reports unavailable')});return ()=>c.abort()},[revision])
 const time=data?.time.filter(r=>r.week.startsWith(year))??[]
 const leave=data?.leave.filter(r=>r.period.startsWith(year))??[]
 function download(){
  const file=new Blob([JSON.stringify({leave,time},null,2)],{type:'application/json'})
  const url=URL.createObjectURL(file),link=document.createElement('a')
  link.href=url;link.download='pulse-workforce-totals.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
 }
 return <section id="reports" className="panel mt-5"><h2>Administration and reports</h2><p role="status">{message}</p>
 <form onSubmit={async e=>{e.preventDefault();try{const r=await fetch(url+'/locations',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name})});if(!r.ok)throw Error();setName('');refresh(v=>v+1);setMessage('Location saved')}catch{setMessage('Location could not be saved')}}}><label>Location name<input required value={name} onChange={e=>setName(e.target.value)}/></label><button>Add location</button></form>
 <details><summary>Organization records</summary>
 <label>Record type<select value={master} onChange={e=>{setMaster(e.target.value);select(null)}}>{['departments','locations','customers','projects'].map(m=><option key={m}>{m}</option>)}</select></label>
 <RecordQueue<{id:number;name:string;archived:number}> alphabetical key={master} title={master} endpoint={url+'/masters/'+master} revision={revision}
 render={row=><p>{row.name} · {row.archived?'Archived':'Active'} <button onClick={()=>select(row)}>Edit {row.name}</button></p>}/>
 {selected&&<form key={selected.id} onSubmit={async e=>{
   e.preventDefault();const f=new FormData(e.currentTarget)
   try{const r=await fetch(url+'/masters/'+master+'/'+selected.id,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({
     name:f.get('name'),archived:f.has('archived'),previousName:selected.name,previousArchived:!!selected.archived})})
     if(!r.ok)throw Error((await r.json()).error)
     select(null);refresh(v=>v+1);setMessage('Organization record updated');window.dispatchEvent(new Event('pulse-data-change'))
   }catch(error){setMessage(error instanceof Error?error.message:'Update failed')}
 }}><label>Record name<input name="name" required maxLength={100} defaultValue={selected.name}/></label>
 <label>Archived<input name="archived" type="checkbox" defaultChecked={!!selected.archived}/></label>
 <button>Save organization record</button><button type="button" onClick={()=>select(null)}>Cancel</button></form>}</details>
 <details><summary>Locations</summary>{data?.locations.map(l=><p key={l.id}>{l.id} {l.name}</p>)}</details>
 <button onClick={()=>refresh(v=>v+1)}>Refresh reports</button>
 <label>Report year<input maxLength={4} pattern="[0-9]{4}" value={year} onChange={e=>setYear(e.target.value)}/></label><button disabled={!data} onClick={download}>Export displayed totals</button> {data&&/^([0-9]{4})?$/.test(year)&&<a href={url+'/totals.csv?year='+year} download>Download totals CSV</a>}
 <details><summary>Reporting and allocation exceptions</summary>
 <RecordQueue<{id:number;employee:string;number:string;issue:string}> alphabetical title="Routing exceptions" endpoint={url+'/routing-exceptions'} revision={revision}
 render={r=><p>{r.employee} ({r.number}) / {r.issue}. <a href="#allocations">Review allocation and reporting history</a></p>}/></details>
 <TimeReport/><details><summary>Annual leave by status</summary>{leave.map(r=><p key={[r.period,r.state,r.kind].join('/')}>{r.period} {r.kind} {r.state}: {r.days} days</p>)}</details>
 <details><summary>Weekly timesheet totals</summary>{time.map(r=><p key={r.week+r.state}>{r.week} {r.state}: {r.sheets} sheets, {r.minutes} minutes</p>)}</details>
 <details><summary>Recent audit events</summary><RecordQueue<Report['audit'][number] & {queue_date:string;request_id:string|null;resource_ref:string|null}> title="Audit history" endpoint={url+'/audit'} revision={revision} render={r=><p>{r.queue_date} UTC · {r.event} · Actor {r.actor} · Employee {r.subject} {r.resource_ref} {r.request_id&&<small>Request {r.request_id}</small>}</p>}/></details></section>
}
