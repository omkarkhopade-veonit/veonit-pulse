import {useEffect,useState} from 'react'
import {Modal,Status} from './flow'
import {dateText,label} from './format'
type Person={number:string;name:string;department:string;active:number;used:number;reserved:number;entitlement:number|null}
type Request={id:number;name:string;number:string;kind:string;start:string;end:string;days:number;manager:string;state:string;submitted:string|null}
function Requests({rows}:{rows:Request[]}){
 return rows.length?<div className="scrollbox"><table><thead><tr>{['Employee','Type','Dates','Working days','Reporting manager','Status','Submitted'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.id}><td data-field="Employee">{r.name}<br/>{r.number}</td><td data-field="Type">{label(r.kind)}</td><td data-field="Dates">{dateText(r.start)} – {dateText(r.end)}</td><td data-field="Working days">{r.days}</td><td data-field="Manager">{r.manager}</td><td data-field="Status"><Status value={r.state}/></td><td data-field="Submitted">{dateText(r.submitted)}</td></tr>)}</tbody></table></div>:<p>No requests for this selection.</p>
}
export function Ledger({year}:{year:number}){
 const [kind,type]=useState(''),[from,start]=useState(''),[to,end]=useState('')
 const [data,set]=useState<{people:Person[];requests:Request[]}>(),[failed,fail]=useState(false)
 const [q,search]=useState(''),[dept,filter]=useState(''),[active,status]=useState('1'),[page,go]=useState(0),[history,open]=useState<Person>()
 useEffect(()=>{const ctrl=new AbortController()
 fetch('/api/v1/workforce/leave/ledger?year='+year,{signal:ctrl.signal}).then(async r=>{if(!r.ok)throw Error();set(await r.json())}).catch(()=>{if(!ctrl.signal.aborted)fail(true)})
 return ()=>ctrl.abort()},[year])
 if(!data)return <p role="status">{failed?'Select a valid leave year or refresh to retry.':'Loading balances…'}</p>
 const rows=data.people.filter(p=>(!active||String(p.active)===active)&&(!dept||p.department===dept)&&(p.name+' '+p.number).toLowerCase().includes(q.toLowerCase()))
 const ids=new Set(rows.map(p=>p.number))
 const matches=(r:Request)=>(!kind||r.kind===kind)&&(!from||r.end>=from)&&(!to||r.start<=to)
 return <section><h3>Pending requests across the organization</h3><p>Decisions are available only to assigned managers and authorized leadership.</p>
 <label>Leave type<select value={kind} onChange={e=>type(e.target.value)}><option value="">All types</option><option value="pto">Paid time off</option><option value="unpaid">Unpaid</option></select></label>
 <label>Requests from<input type="date" value={from} onChange={e=>start(e.target.value)}/></label><label>Requests through<input type="date" value={to} onChange={e=>end(e.target.value)}/></label>
 <button onClick={()=>{start('');end('');type('');filter('');search('');status('1');go(0)}}>Clear filters</button>
 {from&&to&&from>to&&<p role="alert">Choose an end date after the start date.</p>}
 <Requests rows={data.requests.filter(r=>matches(r)&&r.state==='pending'&&ids.has(r.number))}/>
 <h2>Employee Leave Balances · {year}</h2>
 <label>Search balances<input value={q} onChange={e=>{search(e.target.value);go(0)}}/></label>
 <label>Department<select value={dept} onChange={e=>{filter(e.target.value);go(0)}}><option value="">All departments</option>{[...new Set(data.people.map(p=>p.department))].map(d=><option key={d}>{d}</option>)}</select></label>
 <label>Employment status<select value={active} onChange={e=>{status(e.target.value);go(0)}}><option value="1">Active</option><option value="0">Inactive</option><option value="">All</option></select></label>
 <div className="scrollbox"><table><thead><tr>{['Employee','Entitlement','Taken','Reserved','Available','History'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{rows.slice(page*10,page*10+10).map(p=><tr key={p.number}><td data-field="Employee"><strong>{p.name}</strong> · {p.number}</td><td data-field="Entitlement">{p.entitlement??'Not granted'}</td><td data-field="Taken">{p.used}</td><td data-field="Reserved">{p.reserved}</td><td data-field="Available">{p.entitlement===null?'—':p.entitlement-p.used-p.reserved}</td><td data-field="History"><button onClick={()=>open(p)}>View history</button></td></tr>)}</tbody></table></div>
 {!rows.length?<p>No matches. Try another employee or department.</p>:<><button disabled={!page} onClick={()=>go(page-1)}>Previous</button> Page {page+1} of {Math.ceil(rows.length/10)} <button disabled={(page+1)*10>=rows.length} onClick={()=>go(page+1)}>Next</button></>}
 {history&&<Modal title={history.name+' · '+year} close={()=>open(undefined)}><Requests rows={data.requests.filter(r=>matches(r)&&r.number===history.number)}/><footer><button onClick={()=>open(undefined)}>Close</button></footer></Modal>}</section>
}
