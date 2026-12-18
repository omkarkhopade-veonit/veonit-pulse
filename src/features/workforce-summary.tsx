import {Shortcuts} from './shortcuts'
import {useEffect,useState} from 'react'
import {Link} from 'react-router'
import {Users,UserRoundCheck,UserRoundSearch,Building2,BriefcaseBusiness,UserPlus,Files,CalendarClock} from 'lucide-react'

type Summary={
 counts:{total:number;recent:number;missing:number}
 groups:{allocation:string;n:number}[]
 distribution:{discipline:string;n:number}[]
 projects:{id:number;customer:string;project:string;n:number;managers:string}[]
 weeks:{number:string;name:string;monday:string;customer:string;project:string}[]
}
const categories=[
 ['total','Total Employees',Users],
 ['allocated','Allocated Employees',UserRoundCheck],
 ['unallocated','Unallocated Employees',UserRoundSearch],
 ['internal','Internal Operations',Building2],
 ['management','Management & Board',BriefcaseBusiness]
] as const
const directory='/admin/employees?status=active'

export function WorkforceSummary(){
 const [data,setData]=useState<Summary>()
 const [failed,setFailed]=useState(false)
 const [expanded,setExpanded]=useState(false)
 useEffect(()=>{
  const ctrl=new AbortController()
  fetch('/api/v1/workforce/employees/summary',{signal:ctrl.signal}).then(async r=>{
   if(!r.ok)throw Error()
   setData(await r.json())
  }).catch(()=>{if(!ctrl.signal.aborted)setFailed(true)})
  return ()=>ctrl.abort()
 },[])
 if(failed)return <p role="alert">Workforce unavailable. Refresh to reconnect.</p>
 if(!data)return <p role="status">Loading workforce…</p>
 const count=(key:string)=>key==='total'?data.counts.total:data.groups.find(g=>g.allocation===key)?.n??0
 const overdue=new Set(data.weeks.map(w=>w.number+w.monday)).size
 return <div className="workforce">
 <div className="summary-grid">
 <section className="panel"><h2>Active Workforce</h2>
 {categories.map(([key,label,Icon])=><Link key={key} className={'work-row '+key} to={directory+(key==='total'?'':'&allocation='+key)}>
 <Icon size={17}/>{label}<strong>{count(key)}</strong></Link>)}</section>
 <section className="panel"><h2>Technology – Operations Distribution</h2>
 <div className="distribution">{data.distribution.map(row=><Link key={row.discipline} to={directory+'&discipline='+encodeURIComponent(row.discipline)}>
 <span>{row.discipline}</span><span className="bar"><i style={{width:100*row.n/data.distribution[0].n+'%'}}/></span><b>{row.n}</b></Link>)}
 {!data.distribution.length&&<p>No active employees</p>}</div></section></div>
 <div className="watch">
 <Link className="panel" to={directory+'&metric=recent'} title="Active employees who joined in the last 30 calendar days"><UserPlus/><strong>{data.counts.recent}</strong>New Joiners<small>Last 30 days</small></Link>
 <Link className="panel" to="/admin/onboarding?missing=1" title="Recent joiners with missing documents or corrections"><Files/><strong>{data.counts.missing}</strong>Pending Documents<small>New joiners with outstanding files</small></Link>
 <button className="panel" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)} title="Required employee weeks still missing after Friday"><CalendarClock/><strong>{overdue}</strong>Pending Mandatory Timesheets<small>Current month · {expanded?'Hide':'View'} weeks</small></button>
 </div>
 {expanded&&<section className="panel"><h2>Missing submissions this month</h2>{data.weeks.length?<table><thead><tr><th>Employee</th><th>Week starting</th><th>Customer</th><th>Project</th></tr></thead><tbody>{data.weeks.map((w,i)=><tr key={i}><td data-field="Employee">{w.name} · {w.number}</td><td data-field="Week starting">{w.monday}</td><td data-field="Customer">{w.customer}</td><td data-field="Project">{w.project}</td></tr>)}</tbody></table>:<p>All required weeks submitted.</p>}</section>}
 <Shortcuts admin/><section className="panel"><h2>Current Project Allocation</h2>
 {data.projects.length?<table><thead><tr><th>Customer</th><th>Project</th><th>Reporting manager</th><th>Employees</th><th>Status</th><th>Directory</th></tr></thead>
 <tbody>{data.projects.map(p=><tr key={p.id}><td data-field="Customer">{p.customer}</td><td data-field="Project">{p.project}</td><td data-field="Reporting manager">{p.managers}</td><td data-field="Employees"><strong>{p.n}</strong></td><td data-field="Status"><span className="badge">Active</span></td><td data-field="Directory"><Link to={directory+'&project='+p.id}>View employees</Link></td></tr>)}</tbody></table>:<p>No current allocations</p>}</section>
 </div>
}
