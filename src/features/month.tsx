import {useState} from 'react'
import {dateText} from './format'
export type Holiday={name:string;day:string;calendar?:string;customer_id?:number;revision?:number}
type Change={day:string;previous_name:string;new_name:string|null;calendar:string;recorded_at:string}
const now=new Date().toISOString().slice(0,10)
export function Month({year,changeYear,entries,changes=[],update}:{year:number;changeYear:(y:number)=>void;entries:Holiday[];changes?:Change[];update?:(data:unknown)=>void}){
 const [month,select]=useState(Number(now.slice(5,7))-1),[filter,choose]=useState('')
 const start=new Date(Date.UTC(year,month,1))
 const pad=(start.getUTCDay()+6)%7
 const visible=entries.filter(e=>!filter||e.calendar===filter)
 function shift(delta:number){
 const next=new Date(Date.UTC(year,month+delta,1))
 if(next.getUTCFullYear()!==year)changeYear(next.getUTCFullYear())
 select(next.getUTCMonth())
 }
 return <section className="month"><div className="spread"><h3>{start.toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'})}</h3>
 <div><button onClick={()=>shift(-1)}>Previous month</button><button onClick={()=>{changeYear(Number(now.slice(0,4)));select(Number(now.slice(5,7))-1)}}>Today</button><button onClick={()=>shift(1)}>Next month</button></div></div>
 {update&&<label>Filter holiday calendar<select value={filter} onChange={e=>choose(e.target.value)}><option value="">All calendars</option>{[...new Set(entries.map(e=>e.calendar))].map(c=><option key={c}>{c}</option>)}</select></label>}
 {import.meta.env.DEV&&<p>Local sample dates · For demonstration only</p>}
 <div className="month-grid">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=><strong key={d}>{d}</strong>)}
 {Array.from({length:pad},(_,i)=><div key={'space'+i}/>)}
 {Array.from({length:new Date(Date.UTC(year,month+1,0)).getUTCDate()},(_,i)=>{
 const day=new Date(Date.UTC(year,month,i+1)).toISOString().slice(0,10),events=visible.filter(e=>e.day===day)
 return <div key={day} className={(day===now?'today ':'')+(events.length?'holiday':'')}><b>{i+1}</b>{[...new Set(events.map(e=>e.name))].map(n=><small key={n}>{n}</small>)}</div>})}</div>
 <h3>Applicable holidays · {year}</h3>
 {!visible.length&&<p>No published dates for this selection.</p>}
 {visible.map(h=><div className="spread entry" key={h.calendar+h.day}><div><strong>{h.name}</strong><p>{dateText(h.day)} · {h.calendar} {h.day>=now?'· Upcoming':''}</p></div>
 {update&&h.day>now&&<details><summary>Manage holiday</summary><form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);const archived=f.has('archive')
 if(archived&&!window.confirm('Archive this future holiday? The revision history will remain available.'))return
 update({day:h.day,customerId:h.customer_id,revision:h.revision,name:archived?null:f.get('name')})}}>
 <label>Revised holiday name<input name="name" defaultValue={h.name} maxLength={100} required/></label>
 <label>Archive date<input type="checkbox" name="archive"/></label><button>Save holiday</button></form></details>}</div>)}
 {!!changes.length&&<details><summary>Holiday revision history</summary>{changes.map((c,i)=><p key={i}>{dateText(c.day)} · {c.calendar} · {c.previous_name} → {c.new_name??'Archived'} · {c.recorded_at} UTC</p>)}</details>}
 </section>
}
