import {useEffect,useState} from 'react'
import {Status} from './flow'
import {dateText} from './format'
type Progress={number:string;name:string;joined_on:string|null;recent:number;files:number;submitted:number;missing:number;reviews:number;verified:number;tasks:number;todo:number;done:number}
function stage(r:Progress){
 if(!r.files&&!r.tasks)return 'No requirements'
 if(r.todo+r.missing)return 'Action required'
 if(r.done<r.tasks||r.reviews)return 'Awaiting HR verification'
 return r.verified===r.files?'Verified':'Security review'
}
export function Journey({admin=false,revision=0}:{admin?:boolean;revision?:number}){
 const [rows,setRows]=useState<Progress[]>(),[error,fail]=useState(false),[search,filter]=useState(''),[later,defer]=useState(false)
 const [missing,restrict]=useState(location.search.includes('missing=1'))
 useEffect(()=>{
 const c=new AbortController()
 fetch('/api/v1/workforce/onboarding/progress',{signal:c.signal}).then(async r=>{if(!r.ok)throw Error();setRows((await r.json()).rows)}).catch(()=>{if(!c.signal.aborted)fail(true)})
 return ()=>c.abort()
 },[revision])
 if(error)return <p role="alert">Onboarding progress unavailable. Refresh to retry.</p>
 if(!rows)return <p role="status">Checking requirements…</p>
 if(!admin){
 const r=rows[0]
 if(!r||!r.files&&!r.tasks)return null
 if(stage(r)==='Verified')return <p className="guide">Onboarding complete · All assigned requirements verified</p>
 if(later)return <button onClick={()=>defer(false)}>Resume onboarding</button>
 return <section className="guide"><div className="spread"><h2>Getting started at VeonIT</h2><Status value={stage(r)}/></div>
 <p>{r.done} of {r.tasks} checklist items complete · {r.submitted} of {r.files} documents submitted · {r.verified} verified</p>
 {r.todo+r.missing>0?<><p>Confirm your profile, upload your documents and return here to track HR review.</p><a className="retry" href={r.todo?'/employee/profile':'/employee/documents'}>Continue</a><button onClick={()=>defer(true)}>Complete Later</button></>:<p>Your submission is complete. We’ll show review updates here.</p>}</section>
 }
 const visible=rows.filter(r=>(!missing||r.recent&&r.missing)&&(r.name+' '+r.number).toLowerCase().includes(search.toLowerCase()))
 return <section><div className="spread"><h2>{missing?'New joiners with outstanding documents':'Employee progress'}</h2><a href="/admin/documents">Assign documents</a></div>
 <label>Find employee by name or number<input type="search" value={search} onChange={e=>filter(e.target.value)}/></label>{missing&&<button onClick={()=>restrict(false)}>All employees</button>}
 <div className="scrollbox"><table id="progress"><thead><tr>{['Employee','Joined','Checklist done','Files submitted','Verified','Employee actions','HR reviews','Status','Details'].map(t=><th key={t}>{t}</th>)}</tr></thead><tbody>{visible.map(r=><tr key={r.number}><td data-field="Employee"><strong>{r.name}</strong><br/>{r.number}</td><td data-field="Joining date">{dateText(r.joined_on)}</td><td data-field="Checklist done">{r.done}/{r.tasks}</td><td data-field="Files submitted">{r.submitted}/{r.files}</td><td data-field="Verified">{r.verified}</td><td data-field="Employee actions">{r.missing+r.todo}</td><td data-field="HR reviews">{r.reviews+r.tasks-r.done-r.todo}</td><td data-field="Status"><Status value={stage(r)}/></td><td data-field="Details"><a href={'/admin/employees?search='+encodeURIComponent(r.number)}>View details</a>{!!r.reviews&&<a className="block" href={'/admin/documents?search='+encodeURIComponent(r.number)}>Review files</a>}</td></tr>)}</tbody></table>{!visible.length&&<p>No employees match this filter.</p>}</div></section>
}
