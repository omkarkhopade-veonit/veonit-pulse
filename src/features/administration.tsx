import {OrganizationRecords} from './organization-records'
import {OperationalReports} from './operational-reports'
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

 const [auditFilters,setAuditFilters]=useState('')
 const [year,setYear]=useState('')
 const url='/api/v1/workforce/administration'
 useEffect(()=>{const c=new AbortController();fetch(url,{signal:c.signal}).then(async r=>{if(!r.ok)throw Error();setData(await r.json())}).catch(()=>{if(!c.signal.aborted)setMessage('Reports unavailable')});return ()=>c.abort()},[revision])
 const time=data?.time.filter(r=>r.week.startsWith(year))??[]
 const leave=data?.leave.filter(r=>r.period.startsWith(year))??[]
 function download(){
  window.location.assign(url+'/totals.json?year='+encodeURIComponent(year))
 }
 return <section id="reports" className="panel mt-5"><h2>Administration and reports</h2><p role="status">{message}</p>
 <form onSubmit={async e=>{e.preventDefault();try{const r=await fetch(url+'/locations',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name})});if(!r.ok)throw Error();setName('');refresh(v=>v+1);setMessage('Location saved')}catch{setMessage('Location could not be saved')}}}><label>Location name<input required value={name} onChange={e=>setName(e.target.value)}/></label><button>Add location</button></form>
 <details><summary>Organization records</summary>
 <label>Record type<select value={master} onChange={e=>{setMaster(e.target.value)}}>{['departments','locations','customers','projects'].map(m=><option key={m}>{m}</option>)}</select></label>
 <OrganizationRecords key={master} master={master}/></details>
 <details><summary>Locations</summary>{data?.locations.map(l=><p key={l.id}>{l.name}</p>)}</details>
 <button onClick={()=>refresh(v=>v+1)}>Refresh reports</button>
 <label>Report year<input maxLength={4} pattern="[0-9]{4}" value={year} onChange={e=>setYear(e.target.value)}/></label><button disabled={!data||!/^([0-9]{4})?$/.test(year)} onClick={download}>Export displayed totals</button> {data&&/^([0-9]{4})?$/.test(year)&&<a href={url+'/totals.csv?year='+year} download>Download totals CSV</a>}
 <details><summary>Reporting and allocation exceptions</summary>
 <RecordQueue<{id:number;employee:string;number:string;issue:string}> alphabetical title="Routing exceptions" endpoint={url+'/routing-exceptions'} revision={revision}
 render={r=><p>{r.employee} ({r.number}) / {r.issue}. <a href="/admin/allocations">Review allocation and reporting history</a></p>}/></details>
 <OperationalReports/><TimeReport/><details><summary>Annual leave by status</summary>{leave.map(r=><p key={[r.period,r.state,r.kind].join('/')}>{r.period} {r.kind} {r.state}: {r.days} days</p>)}</details>
 <details><summary>Weekly timesheet totals</summary>{time.map(r=><p key={r.week+r.state}>{r.week} {r.state}: {r.sheets} sheets, {r.minutes} minutes</p>)}</details>
 <details><summary>Recent audit events</summary><form key={'form:'+auditFilters} onSubmit={e=>{
 e.preventDefault();const filters=new URLSearchParams()
 for(const [key,value] of new FormData(e.currentTarget))if(typeof value==='string'&&value.trim())filters.set(key,value.trim())
 setAuditFilters(filters.toString())
 }} onReset={()=>setAuditFilters('')}>
 {Object.entries({actor:'Actor reference',action:'Audit action',resourceType:'Resource type',resourceId:'Resource identifier',requestId:'Request ID',from:'Audit from date',to:'Audit through date'}).map(([key,label])=>
 <label key={key}>{label}<input type={key==='from'||key==='to'?'date':'text'} name={key} defaultValue={new URLSearchParams(auditFilters).get(key)??''} maxLength={128}/></label>)}
 <button>Apply audit filters</button><button type="reset">Clear audit filters</button></form><RecordQueue<Report['audit'][number] & {queue_date:string;request_id:string|null;resource_ref:string|null;metadata:string|null}> key={auditFilters} filters={auditFilters} initialSort="newest" title="Audit history" endpoint={url+'/audit'} revision={revision} render={r=><p className="pulse-story audit-item"><strong>{r.event}</strong><br/>{r.queue_date} UTC · Actor {r.actor} · Employee {r.subject} {r.resource_ref&&<button onClick={()=>{if(r.resource_ref){const [resourceType,...id]=r.resource_ref.split('/');setAuditFilters(new URLSearchParams({resourceType,resourceId:id.join('/')}).toString())}}}>{r.resource_ref}</button>} {r.metadata&&<small>{r.metadata}</small>} {r.request_id&&<small>Request {r.request_id}</small>}</p>}/></details></section>
}
