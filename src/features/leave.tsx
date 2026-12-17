import {Reference} from './reference'
import {RecordQueue} from './record-queue'
import {useEffect,useState} from 'react'
type Row={id:number;name?:string;kind:string;start:string;end:string;days:number;state:string;reason:string;decision_note:string|null}
type Data={adjustments:{previous_days:number;days:number;reason:string;created_at:string}[];journal:{request_id:number;state:string;reserved_delta:number;used_delta:number}[];available:number;pending:number;used:number;entitlement:number;mine:Row[];review:Row[];holidays:{name:string;day:string}[]}
export function Leave({admin,view='all',review=true}:{admin:boolean;view?:'all'|'leaves'|'holidays'|'approvals';review?:boolean}){
 const [year,setYear]=useState(()=>new Date().getFullYear()),[data,setData]=useState<Data>(),[message,setMessage]=useState(''),[revision,refresh]=useState(0)
 const [calendarHistory,setCalendarHistory]=useState<{name:string;revision:number;working_days:string;recorded_at:string|null;actor:string|null}[]>([])
 const [calendars,setCalendars]=useState<{customer_id:number;name:string;working_days:string;revision:number}[]>([])
 const base='/api/v1/workforce/leave'
 useEffect(()=>{const c=new AbortController();fetch(base+'?year='+year,{signal:c.signal}).then(async r=>{if(!r.ok)throw Error();setData(await r.json())}).catch(()=>{if(!c.signal.aborted)setMessage('Leave unavailable')});return ()=>c.abort()},[year,revision])
 useEffect(()=>{
   if(!admin)return
   const ctrl=new AbortController()
   fetch(base+'/calendars?year='+year,{signal:ctrl.signal}).then(async r=>{if(!r.ok)throw Error();const b=await r.json();if(!ctrl.signal.aborted){setCalendars(b.rows);setCalendarHistory(b.history)}})
   .catch(()=>{if(!ctrl.signal.aborted){setCalendars([]);setMessage('Calendars unavailable')}})
   return ()=>ctrl.abort()
 },[admin,year,revision])
 async function save(path:string,input:unknown,method='POST'){try{const r=await fetch(base+path,{method,headers:{'content-type':'application/json'},body:JSON.stringify(input)});if(!r.ok)throw Error((await r.json()).error);setMessage('Saved');refresh(n=>n+1);window.dispatchEvent(new Event('pulse-data-change'))}catch(e){setMessage(e instanceof Error?e.message:'Could not save')}}
 const [range,setRange]=useState({start:'',end:'',kind:'pto'})
 const [estimate,setEstimate]=useState('')
 useEffect(()=>{
  const ctrl=new AbortController()
  if(range.start&&range.end){
   const params=new URLSearchParams({start:range.start,end:range.end})
   fetch(base+'/estimate?'+params,{signal:ctrl.signal}).then(async r=>{
    const body=await r.json()
    if(!ctrl.signal.aborted)setEstimate(r.ok?body.days+' working days ? '+(range.kind==='pto'?'Paid time off':'Unpaid leave'):body.error)
   }).catch(()=>{if(!ctrl.signal.aborted)setEstimate('Estimate unavailable')})
  }
  return ()=>ctrl.abort()
 },[range])
 return <section id="leave-requests" className="panel mt-5"><h2>Leave and holidays</h2><label>Leave year<input type="number" value={year} onChange={e=>setYear(Number(e.target.value))}/></label><p role="status">{message||(!data?'Loading leave records?':'')}</p>{data&&<>{(view==='all'||view==='leaves')&&<><p>{data.available} days available · {data.pending} reserved · {data.used} used · {data.entitlement} granted</p>
 <form onSubmit={e=>{e.preventDefault();void save('',Object.fromEntries(new FormData(e.currentTarget)))}}><label>Leave category<select name="kind" onChange={e=>{setEstimate('');setRange({...range,kind:e.target.value})}}><option value="pto">Paid time off</option><option value="unpaid">Unpaid</option></select></label><label>Leave start<input type="date" name="start" onChange={e=>{setEstimate('');setRange({...range,start:e.target.value})}} required/></label><label>Leave end<input type="date" name="end" onChange={e=>{setEstimate('');setRange({...range,end:e.target.value})}} required/></label><output aria-live="polite">{estimate}</output><label>Leave reason<input name="reason" required maxLength={500}/></label><button className="retry">Request leave</button></form>
 <RecordQueue<Row> endpoint={base+'/history'} title="My leave history" initialSort="newest" revision={revision} render={r=><article key={r.id}>{r.start} — {r.end} · {r.kind} · {r.days} days · {r.state}<p>{r.decision_note}</p>{r.state==='pending'&&<button onClick={()=>void save('/'+r.id+'/decision',{state:'withdrawn',note:''})}>Withdraw request</button>}</article>}/>
 </>}{review&&view!=='holidays'&&<RecordQueue<Row> title="Leave approvals" endpoint={base+'/review'} revision={revision} render={r=><form key={r.id} onSubmit={e=>{e.preventDefault();void save('/'+r.id+'/decision',{state:((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement).value,note:new FormData(e.currentTarget).get('note')})}}><strong>{r.name}</strong><p>{r.start} — {r.end} · {r.days} days · {r.kind} · {r.reason}</p><label>Leave decision note<input name="note"/></label><button value="approved">Approve leave</button><button value="rejected">Reject leave</button></form>}/>}
 {(view==='all'||view==='leaves')&&<><details><summary>Entitlement adjustment history</summary>{data.adjustments.length?data.adjustments.map((v,i)=><p key={i}>{v.created_at} UTC · {v.previous_days} to {v.days} days · {v.reason}</p>):<p>No adjustments for this year</p>}</details>
 <details><summary>My PTO journal</summary>{data.journal.map(j=><p key={j.request_id+j.state}>Request {j.request_id} {j.state}: reserved {j.reserved_delta}, used {j.used_delta}</p>)}</details>
 </>}{admin&&view!=='approvals'&&<details><summary>{view==='holidays'?'Configure annual calendars':view==='leaves'?'Manage annual grants':'Configure annual calendars and grants'}</summary>
 {view!=='leaves'&&<>
 <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void save('/calendar',{customerId:Number(f.get('customer')),year,workingDays:f.getAll('days').map(Number)})}}><Reference name="customer" kind="customer" label="Calendar owner customer" required/><fieldset><legend>Working days for {year}</legend>{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((s,i)=><label key={s}><input type="checkbox" name="days" value={i}/>{s}</label>)}</fieldset><button>Create annual calendar</button></form>
 <details><summary>Calendar revision history</summary>{calendarHistory.map(r=><p key={r.name+r.revision}>{r.name} v{r.revision} / {(JSON.parse(r.working_days) as number[]).map(i=>['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][i]).join(', ')} / {r.recorded_at??'Baseline date unavailable'} / {r.actor??'Author unavailable'}</p>)}</details>
 {calendars.map(c=><form key={year+'-'+c.customer_id+'-'+c.revision} onSubmit={e=>{
   e.preventDefault();void save('/calendar',{customerId:c.customer_id,revision:c.revision,year,workingDays:new FormData(e.currentTarget).getAll('days').map(Number)},'PATCH')
 }}><fieldset><legend>{c.name} working week for {year}</legend>{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((day,i)=><label key={day}>
 <input name="days" type="checkbox" defaultChecked={JSON.parse(c.working_days).includes(i)} value={i}/>{day}</label>)}</fieldset><button>Update calendar</button></form>)}
 </>}{view!=='holidays'&&<>
 <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void save('/grant',{employeeId:Number(f.get('employee')),days:Number(f.get('days')),year})}}><Reference name="employee" kind="employee" label="Grant employee" required/><label>Annual PTO days<input type="number" required min="0" max="366" name="days"/></label><button>Record annual grant</button></form>
 <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void save('/adjustment',{employeeId:Number(f.get('employee')),year,previousDays:Number(f.get('previous')),days:Number(f.get('days')),reason:f.get('reason')})}}>
 <Reference name="employee" kind="employee" label="Adjustment employee" required/><label>Current entitlement<input required type="number" min="0" name="previous"/></label>
 <label>Revised entitlement<input required type="number" min="0" max="366" name="days"/></label><label>Adjustment reason<input required maxLength={300} name="reason"/></label>
 <button>Adjust entitlement</button></form></>}</details>}
 {(view==='all'||view==='holidays')&&<><h3>Applicable holidays</h3>{!data.holidays.length&&<p>No applicable holidays for this year.</p>}{data.holidays.map(h=><p key={h.day}>{h.day} · {h.name}</p>)}
 {admin&&<form onSubmit={e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.currentTarget));void save('/holiday',{...v,customerId:Number(v.customerId)})}}><Reference name="customerId" kind="customer" label="Calendar customer" required/><label>Holiday date<input type="date" name="day" required/></label><label>Holiday name<input required name="name"/></label><button>Publish holiday</button></form>}</>}</>}</section>
}
