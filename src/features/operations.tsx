import {Status} from './flow'
import {dateText} from './format'
import {OrganizationRecords} from './organization-records'
import {RecordQueue} from './record-queue'
import {useEffect,useState,type FormEvent} from 'react'
type Option={id:number;name:string;number?:string;customerId?:number;internal?:number;calendar?:number;mandatory?:number}
type Assignment={projectId:number;id:number;number:string;employee:string;project:string;customer:string;manager:string;classification:string;start:string;end:string|null}
type Data={customers:Option[];projects:Option[];employees:Option[];managers:Option[];assignments:Assignment[]}
const base='/api/v1/workforce/operations'
function Choice({label,name,options}:{label:string;name:string;options:Option[]}){
 return <label>{label}<select name={name} required defaultValue=""><option value="" disabled>Select…</option>{options.map(row=><option key={row.id} value={row.id}>{row.name}{row.number?' · '+row.number:''}</option>)}</select></label>
}
export function Operations({admin,view='all'}:{admin:boolean;view?:string}){
 const [filter,setFilter]=useState(''),[customer,setCustomer]=useState(''),[employeeQuery,setEmployeeQuery]=useState(''),[busy,setBusy]=useState(false)
 const [history,setHistory]=useState<{employee_id:number;employee:string;manager:string;effective_from:string|null;effective_to:string|null;revision:number}[]>([])
 const [subject,setSubject]=useState('')
 const [data,setData]=useState<Data>(),[revision,reload]=useState(0),[status,message]=useState('')
 useEffect(()=>{const controller=new AbortController();async function load(){if(!admin)return;const response=await fetch(base+'?current=1',{signal:controller.signal});if(!response.ok)throw Error();const result=await response.json();setData(result.data)}void load().catch(()=>{if(!controller.signal.aborted)message('Could not load allocations')});return ()=>controller.abort()},[admin,revision])
 useEffect(()=>{const c=new AbortController();fetch(base+'/reporting-history',{signal:c.signal}).then(async r=>{if(!r.ok)throw Error();setHistory((await r.json()).data)}).catch(()=>{if(!c.signal.aborted)message('Reporting history unavailable')});return ()=>c.abort()},[revision])
 async function save(event:FormEvent<HTMLFormElement>,route:string){
 event.preventDefault();if(busy||route==='archive'&&!window.confirm('Archive this record? Existing history will be retained.'))return;setBusy(true);const form=event.currentTarget
 const payload=Object.fromEntries(Array.from(new FormData(form),([key,value])=>[key,(key.endsWith('Id')||key==='revision')?Number(value):value]))
 try{const response=await fetch(base+'/'+route,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)});if(!response.ok)throw Error((await response.json()).error);message('Changes saved');form.reset();setCustomer('');setEmployeeQuery('');reload(n=>n+1);window.dispatchEvent(new Event('pulse-data-change'))}catch(error){message(error instanceof Error?error.message:'Check dates and existing assignments.')}finally{setBusy(false)}
 }
 const show=(module:string)=>view==='all'||view===module
 return <section id="allocations" className="panel mt-5"><h2>{admin?({customers:'Customer portfolio',projects:'Project portfolio','reporting-managers':'Reporting relationships'} as Record<string,string>)[view]??'Workforce allocations':'My allocation history'}</h2><p role="status">{status}</p>
 {admin&&data&&<div className="grid gap-4 my-4">{show('customers')&&<form onSubmit={e=>save(e,'customers')}><label>Customer legal name<input required name="name"/></label><button className="retry" disabled={busy}>Create customer</button></form>}
 {show('projects')&&<form onSubmit={e=>save(e,'projects')}><Choice name="customerId" label="Project customer" options={data.customers}/><label>Project name<input required name="name"/></label><button className="retry" disabled={busy}>Create project</button></form>}
 {(show('customers')||show('projects'))&&<details><summary>Archive a customer or project</summary>{(['customer','project'] as const).filter(kind=>show(kind+'s')).map(kind=><form key={kind} onSubmit={e=>save(e,'archive')}><input type="hidden" name="kind" value={kind}/><Choice label={'Archive '+kind} name="recordId" options={kind==='customer'?data.customers:data.projects}/><button disabled={busy} className="danger">Archive {kind}</button></form>)}</details>}
 {show('projects')&&<details><summary>Customer project timesheet policy</summary><form onSubmit={e=>save(e,'timesheet-policy')}><Choice name="projectId" label="Timesheet policy project" options={data.projects.filter(p=>!data.customers.find(c=>c.id===p.customerId)?.internal)}/><label>Policy effective date<input type="date" required name="effectiveFrom"/></label><label>Weekly submission<select name="mandatory"><option value="optional">Optional</option><option value="required">Required</option></select></label><button>Save project policy</button></form></details>}
 {show('allocations')&&<form onSubmit={e=>save(e,'assign')}><label>Find an employee<input type="search" value={employeeQuery} onChange={e=>setEmployeeQuery(e.target.value)}/></label><Choice label="Assign employee" name="employeeId" options={data.employees.filter(x=>(x.name+" "+x.number).toLowerCase().includes(employeeQuery.toLowerCase()))}/><label>Filter projects by customer<select value={customer} onChange={e=>setCustomer(e.target.value)}><option value="">All customers</option>{data.customers.map(c=><option value={c.id} key={c.id}>{c.name}</option>)}</select></label><Choice label="Destination project" name="projectId" options={data.projects.filter(p=>!customer||p.customerId===Number(customer)).map(p=>({...p,name:(data.customers.find(c=>c.id===p.customerId)?.name??'')+' / '+p.name}))}/><Choice label="Internal reporting manager" name="managerId" options={data.managers}/><label>Effective start<input type="date" name="start" required/></label><button className="retry" disabled={busy}>Assign project</button></form>}</div>}
 {(show('reporting-managers')||!admin)&&<details><summary>Internal reporting history</summary>{history.map(h=><p key={h.employee_id+'-'+h.revision}>{h.employee} reports to {h.manager} | {h.effective_from??'Start date unavailable'} to {h.effective_to??'present'}</p>)}</details>}
 {admin&&data&&show('reporting-managers')&&<form onSubmit={e=>save(e,'reporting-manager')}><label>Reporting employee<select required name="employeeId" value={subject} onChange={e=>setSubject(e.target.value)}><option value="">Choose employee</option>{data.employees.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label><Choice label="New organizational RM" name="managerId" options={data.managers}/><input type="hidden" name="revision" value={history.find(h=>h.employee_id===Number(subject)&&!h.effective_to)?.revision??0}/><button>Update reporting manager</button></form>}
 {admin&&data&&['customers','projects','allocations'].includes(view)&&<section><div className="spread"><h3>Current staffing</h3><label>Search customers, projects or people<input type="search" value={filter} onChange={e=>setFilter(e.target.value)}/></label></div>
 <div className="flow-grid">{data.customers.map(c=>{
 const projects=data.projects.filter(p=>p.customerId===c.id)
 const matches=(v:string)=>v.toLowerCase().includes(filter.toLowerCase())
 const relevant=projects.filter(p=>matches(c.name+' '+p.name)||data.assignments.some(a=>a.projectId===p.id&&matches(a.employee+' '+a.number+' '+a.manager)))
 if(!matches(c.name)&&!relevant.length)return null
 return <div className="tile" key={c.id}><div className="spread"><h3>{c.name}</h3><Status value={c.internal?'internal':'customer'}/></div>
 {relevant.map(p=>{const team=data.assignments.filter(a=>a.projectId===p.id)
 return <details key={p.id}><summary>{p.name} · {team.length} assigned</summary><p>Active · {c.name} calendar {p.calendar?'configured':'not configured for this year'} · {c.internal||p.mandatory?'Required':'Optional'} weekly reporting</p>
 {team.map(a=><div className="entry" key={a.id}><strong>{a.employee} · {a.number}</strong><p>{a.classification} · Since {dateText(a.start)} · Manager {a.manager}</p></div>)}
 <a href={'/admin/employees?status=active&project='+p.id}>View employees</a></details>})}
 {!projects.length&&<a href="/admin/projects">Add a project</a>}</div>})}</div></section>}
 {(show('allocations')||!admin)&&<RecordQueue<Assignment> endpoint={base+'/assignments'} title="Assignment history" revision={revision} initialSort="newest" render={row=><article key={row.id} className="border-t py-3"><strong>{row.employee} · {row.number}</strong><p>{row.classification} · {row.customer} / {row.project} · RM {row.manager}</p><p>{dateText(row.start)} — {row.end?dateText(row.end):'Open'}</p>{admin&&!row.end&&<form onSubmit={e=>save(e,'relieve')}><input type="hidden" name="assignmentId" value={row.id}/><label>Relief date<input type="date" required min={row.start} name="end"/></label><button className="retry" disabled={busy}>Relieve assignment</button></form>}</article>}/>}
 {admin&&data&&(view==='customers'||view==='projects')&&<OrganizationRecords externalRevision={revision} master={view} onSaved={()=>reload(n=>n+1)}/>}</section>
}
