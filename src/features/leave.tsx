import {Month,type Holiday} from './month'
import {Modal,Status} from './flow'
import {label,dateText} from './format'
import {Ledger} from './ledger'
import {Reference} from './reference'
import {RecordQueue} from './record-queue'
import {useEffect,useState} from 'react'
type Row={manager?:string;submitted?:string;id:number;name?:string;kind:string;start:string;end:string;days:number;state:string;reason:string;decision_note:string|null}
type Data={adjustments:{previous_days:number;days:number;reason:string;created_at:string}[];journal:{request_id:number;state:string;reserved_delta:number;used_delta:number}[];available:number;pending:number;used:number;entitlement:number;mine:Row[];review:Row[];holidays:{name:string;day:string}[]}
export function Leave({admin,view='all',review=true}:{admin:boolean;view?:'all'|'leaves'|'holidays'|'approvals';review?:boolean}){
 const [applying,apply]=useState(false),[busy,saving]=useState(false)
 const [decision,decide]=useState<{row:Row;state:'approved'|'rejected'}>()
 const [year,setYear]=useState(()=>new Date().getFullYear()),[data,setData]=useState<Data>(),[message,setMessage]=useState(''),[revision,refresh]=useState(0)
 const [holidays,events]=useState<Holiday[]>([]),[changes,log]=useState<{day:string;previous_name:string;new_name:string|null;calendar:string;recorded_at:string}[]>([])
 const [calendarHistory,setCalendarHistory]=useState<{name:string;revision:number;working_days:string;recorded_at:string|null;actor:string|null}[]>([])
 const [calendars,setCalendars]=useState<{customer_id:number;name:string;working_days:string;revision:number}[]>([])
 const base='/api/v1/workforce/leave'
 useEffect(()=>{if(year<1900||year>9999)return;const c=new AbortController();fetch(base+'?year='+year,{signal:c.signal}).then(async r=>{if(!r.ok)throw Error();const result=await r.json();if(!c.signal.aborted)setData(result)}).catch(()=>{if(!c.signal.aborted)setMessage('Leave unavailable')});return ()=>c.abort()},[year,revision])
 useEffect(()=>{
   if(!admin||view==='leaves'||year<1900||year>9999)return
   const ctrl=new AbortController()
   fetch(base+'/calendars?year='+year,{signal:ctrl.signal}).then(async r=>{if(!r.ok)throw Error();const b=await r.json();if(!ctrl.signal.aborted){events(b.holidays);log(b.changes);setCalendars(b.rows);setCalendarHistory(b.history)}})
   .catch(()=>{if(!ctrl.signal.aborted){setCalendars([]);setMessage('Calendars unavailable')}})
   return ()=>ctrl.abort()
 },[admin,year,revision,view])
 async function save(path:string,input:unknown,method='POST'){if(busy)return;saving(true);try{const r=await fetch(base+path,{method,headers:{'content-type':'application/json'},body:JSON.stringify(input)});if(!r.ok)throw Error((await r.json()).error);setMessage(!path?'Leave request submitted':decision?'Decision saved':'Saved');apply(false);decide(undefined);setEstimate('');setRange({start:'',end:'',kind:'pto'});refresh(n=>n+1);window.dispatchEvent(new Event('pulse-data-change'))}catch(e){setMessage(e instanceof Error?e.message:'Could not save')}finally{saving(false)}}
 const [range,setRange]=useState({start:'',end:'',kind:'pto'})
 const [estimate,setEstimate]=useState('')
 useEffect(()=>{
  const ctrl=new AbortController()
  if(range.start&&range.end){
   const params=new URLSearchParams({start:range.start,end:range.end})
   fetch(base+'/estimate?'+params,{signal:ctrl.signal}).then(async r=>{
    const body=await r.json()
    if(!ctrl.signal.aborted)setEstimate(r.ok?body.days+(body.days===1?' working day · ':' working days · ')+(range.kind==='pto'?'Paid time off':'Unpaid leave'):body.error)
   }).catch(()=>{if(!ctrl.signal.aborted)setEstimate('Estimate unavailable')})
  }
  return ()=>ctrl.abort()
 },[range])
 return <section id="leave-requests" className="panel mt-5"><h2>{view==="holidays"?"Holiday calendar":view==="approvals"?"Team leave":admin?"Requests and balances":"Leave overview"}</h2><label>Leave year<input type="number" min="1900" max="9999" value={year||""} onChange={e=>{setYear(Number(e.target.value));setData(undefined);setMessage(Number(e.target.value)<1900||Number(e.target.value)>9999?"Enter a four-digit year.":"")}}/></label><p role="status">{message||(!data?'Loading leave records…':'')}</p>{data&&<>{(view==='all'||view==='leaves')&&!admin&&<><dl className="figures">{Object.entries({'Paid Leave Balance':data.available,'Leave Taken':data.used,'Leave Awaiting Approval':data.pending,'Annual Entitlement':data.entitlement}).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v} {v===1?"day":"days"}</dd></div>)}</dl>
 <button className="retry" onClick={()=>{setMessage('');setRange({start:'',end:'',kind:'pto'});setEstimate('');apply(true)}}>Apply for Leave</button>
 {applying&&<Modal title="Apply for Leave" close={()=>{if(!busy)apply(false)}}><p>{data.available} paid days available in {year}</p>
 <form className="stack" onSubmit={e=>{e.preventDefault();void save('',Object.fromEntries(new FormData(e.currentTarget)))}}><label>Leave category<select name="kind" onChange={e=>{setEstimate('');setRange({...range,kind:e.target.value})}}><option value="pto">Paid time off</option><option value="unpaid">Unpaid</option></select></label><label>Leave start<input type="date" name="start" onChange={e=>{setEstimate('');setRange({...range,start:e.target.value})}} required/></label><label>Leave end<input type="date" name="end" onChange={e=>{setEstimate('');setRange({...range,end:e.target.value})}} required/></label><output aria-live="polite">{range.start&&Number(range.start.slice(0,4))!==year?"Choose the matching leave year first.":estimate}</output><label>Leave reason<input name="reason" required maxLength={500}/></label>{message&&<p role="alert">{message}</p>}<footer><button type="button" disabled={busy} onClick={()=>apply(false)}>Cancel</button><button disabled={busy||!estimate.includes("working day")||Number(range.start.slice(0,4))!==year} className="retry">Submit request</button></footer></form>
</Modal>}
  <RecordQueue<Row> endpoint={base+'/history'} title="My leave history" initialSort="newest" revision={revision} render={r=><article key={r.id}>{r.start} — {r.end} · {label(r.kind)} · {r.days} {r.days===1?'day':'days'} <Status value={r.state}/><p>{r.decision_note}</p>{r.state==='pending'&&<button onClick={()=>void save('/'+r.id+'/decision',{state:'withdrawn',note:''})}>Withdraw request</button>}</article>}/>
 </>}{review&&view!=='holidays'&&<RecordQueue<Row> title="Leave approvals" endpoint={base+'/review'} revision={revision} render={r=><article><div className="spread"><strong>{r.name}</strong><Status value={r.state}/></div><p>{label(r.kind)} · {dateText(r.start)} – {dateText(r.end)} · {r.days} {r.days===1?'day':'days'}</p><p>Manager · {r.manager} · Submitted {dateText(r.submitted)}</p><p>{r.reason}</p><button className="approve" onClick={()=>{setMessage('');decide({row:r,state:'approved'})}}>Approve leave</button><button className="danger" onClick={()=>{setMessage('');decide({row:r,state:'rejected'})}}>Reject leave</button></article>}/>}
 {decision&&<Modal title={decision.state==='approved'?'Approve leave':'Reject leave'} close={()=>{if(!busy)decide(undefined)}}><p>{decision.row.name} · {decision.row.days} {decision.row.days===1?'day':'days'} from {dateText(decision.row.start)}</p><form className="stack" onSubmit={e=>{e.preventDefault();void save('/'+decision.row.id+'/decision',{state:decision.state,note:new FormData(e.currentTarget).get('note')})}}><label>Leave decision note<input required={decision.state==='rejected'} maxLength={500} name="note"/></label>{message&&<p role="alert">{message}</p>}<footer><button type="button" disabled={busy} onClick={()=>decide(undefined)}>Cancel</button><button disabled={busy} className={decision.state==='approved'?'approve':'destructive'}>Confirm decision</button></footer></form></Modal>}
 {admin&&view==='leaves'&&<Ledger key={year+'-'+revision} year={year}/>}
  {(view==='all'||view==='leaves')&&!admin&&<><details><summary>Entitlement adjustment history</summary>{data.adjustments.length?data.adjustments.map((v,i)=><p key={i}>{v.created_at} UTC · {v.previous_days} to {v.days} days · {v.reason}</p>):<p>No adjustments for this year</p>}</details>
 <details><summary>Paid leave history</summary>{data.journal.map(j=><p key={j.request_id+j.state}>Request {j.request_id} {j.state}: reserved {j.reserved_delta}, used {j.used_delta}</p>)}</details>
 </>}{admin&&view!=='approvals'&&<details><summary>{view==='holidays'?'Configure annual calendars':view==='leaves'?'Manage annual grants':'Configure annual calendars and grants'}</summary>
 {view!=='leaves'&&<>
 <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void save('/calendar',{customerId:Number(f.get('customer')),year,workingDays:f.getAll('days').map(Number)})}}><Reference name="customer" kind="customer" label="Calendar owner customer" required/><fieldset><legend>Working days for {year}</legend>{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((s,i)=><label key={s}><input type="checkbox" name="days" value={i}/>{s}</label>)}</fieldset><button>Create annual calendar</button></form>
 <details><summary>Calendar revision history</summary>{calendarHistory.map(r=><p key={r.name+r.revision}>{r.name} v{r.revision} / {(JSON.parse(r.working_days) as number[]).map(i=>['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][i]).join(', ')} / {r.recorded_at??'Baseline date unavailable'} / {r.actor??'Author unavailable'}</p>)}</details>
 {calendars.map(c=><form key={year+'-'+c.customer_id+'-'+c.revision} onSubmit={e=>{
   e.preventDefault();void save('/calendar',{customerId:c.customer_id,revision:c.revision,year,workingDays:new FormData(e.currentTarget).getAll('days').map(Number)},'PATCH')
 }}><fieldset><legend>{c.name} working week for {year}</legend>{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((day,i)=><label key={day}>
 <input name="days" type="checkbox" defaultChecked={JSON.parse(c.working_days).includes(i)} value={i}/>{day}</label>)}</fieldset><button>Update calendar</button></form>)}
 </>}{view!=='holidays'&&<>
 <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void save('/grant',{employeeId:Number(f.get('employee')),days:Number(f.get('days')),year})}}><Reference name="employee" kind="employee" label="Grant employee" required/><label>Annual paid leave days<input type="number" required min="0" max="366" name="days"/></label><button>Record annual grant</button></form>
 <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void save('/adjustment',{employeeId:Number(f.get('employee')),year,previousDays:Number(f.get('previous')),days:Number(f.get('days')),reason:f.get('reason')})}}>
 <Reference name="employee" kind="employee" label="Adjustment employee" required/><label>Current entitlement<input required type="number" min="0" name="previous"/></label>
 <label>Revised entitlement<input required type="number" min="0" max="366" name="days"/></label><label>Adjustment reason<input required maxLength={300} name="reason"/></label>
 <button>Adjust entitlement</button></form></>}</details>}
 {(view==='all'||view==='holidays')&&<><Month year={year} changeYear={setYear} entries={admin?holidays:data.holidays} changes={changes} update={admin?(input=>void save('/holiday',input,'PATCH')):undefined}/>
 {admin&&<form onSubmit={e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.currentTarget));void save('/holiday',{...v,customerId:Number(v.customerId)})}}><Reference name="customerId" kind="customer" label="Calendar customer" required/><label>Holiday date<input type="date" name="day" required/></label><label>Holiday name<input required name="name"/></label><button>Publish holiday</button></form>}</>}</>}</section>
}
