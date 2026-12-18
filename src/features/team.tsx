import {useEffect,useState} from 'react'
type Summary={units:{name:string;pending:number}[];people:{name:string;number:string;project:string|null;requests:number;sheets:number;upcoming:string|null}[]}
export function Team(){
 const [team,setTeam]=useState<Summary>(),[error,fail]=useState(false),[query,search]=useState('')
 useEffect(()=>{
 let ctrl=new AbortController()
 function update(){
 ctrl.abort()
 ctrl=new AbortController()
 const {signal}=ctrl
 fetch('/api/v1/workforce/team',{signal}).then(async r=>{
 if(!r.ok)throw Error()
 const result=await r.json()
 if(!signal.aborted){setTeam(result);fail(false)}
 }).catch(()=>{if(!signal.aborted){fail(true);setTeam(undefined)}})
 }
 update()
 window.addEventListener('pulse-data-change',update)
 return ()=>{ctrl.abort();window.removeEventListener('pulse-data-change',update)}
 },[])
 if(!team)return <p role="status">{error?'Team summary unavailable':'Loading team…'}</p>
 return <section className="panel"><h2>Team overview</h2>
 {team.units.map(u=><p key={u.name}>{u.name} · {u.pending} pending leave requests</p>)}
 {!!team.people.length&&<details open><summary>Direct reports ({team.people.length})</summary>
 <label>Find team member<input type="search" value={query} onChange={e=>search(e.target.value)}/></label>
 <div className="flow-grid max-h-56 overflow-auto">{team.people.filter(p=>(p.name+' '+p.number).toLowerCase().includes(query.toLowerCase())).map(p=><div className="pulse-story" key={p.number}><strong>{p.name}</strong> · {p.number}<p>{p.project??'No project under your supervision'}</p>
 <small>Pending · {p.requests} leave · {p.sheets} timesheets</small>{p.upcoming&&<p>Next leave · {p.upcoming}</p>}</div>)}</div></details>}</section>
}
