import {Status} from './flow'
import {dateText} from './format'
type Schedule={day:string;project:string|null;customer:string|null;internal:number;manager:string|null;holiday:string|null;away:number;required:number}
const hours=(n:number)=>Math.floor(n/60)+'h '+String(n%60).padStart(2,'0')+'m'
const offset=(dt:string,n:number)=>new Date(Date.parse(dt)+n*86400000).toISOString().slice(0,10)
import {RecordQueue} from './record-queue'
import {useState,useEffect} from 'react'
type Line={date:string;internal:number;billable:number;note:string}
type Sheet={id:number;week:string;lines:string;revision:number;state:string;feedback:string|null;name?:string;target_minutes:number}
const base='/api/v1/workforce/time'
function monday(){const date=new Date();date.setUTCDate(date.getUTCDate()-(date.getUTCDay()+6)%7);return date.toISOString().slice(0,10)}
function days(week:string){return Array.from({length:7},(_,i)=>({date:new Date(Date.parse(week)+i*86400000).toISOString().slice(0,10),internal:0,billable:0,note:''}))}
export function WeeklyTime({admin,review=true,approvalsOnly=false}:{admin:boolean;review?:boolean;approvalsOnly?:boolean}){
 const [history,setHistory]=useState<{week:string;revision:number;state:string;actor:string;created_at:string;feedback:string|null}[]>([])
 const [schedule,plan]=useState<Schedule[]>([]),[busy,saving]=useState(false),[dirty,change]=useState(false),[loaded,ready]=useState('')
 function move(next:string){
 if(!next||new Date(next).getUTCDay()!==1){setMessage('Choose the Monday that starts your week.');return}
 if(next===week||busy||dirty&&!window.confirm('Discard unsaved time entries?'))return
 change(false);ready('');setWeek(next);setMessage('')
 }
 const [target,setTarget]=useState<number>()
 const [week,setWeek]=useState(monday),[lines,setLines]=useState(()=>days(monday())),[mine,setMine]=useState<Sheet[]>([]),[message,setMessage]=useState(''),[version,refresh]=useState(0)
 const current=mine.find(r=>r.week===week),locked=current?.state==='approved'||current?.state==='submitted'
 useEffect(()=>{
 if(!dirty)return
 function warn(event:BeforeUnloadEvent){event.preventDefault();event.returnValue=true}
 window.addEventListener('beforeunload',warn)
 return ()=>window.removeEventListener('beforeunload',warn)
 },[dirty])
 useEffect(()=>{if(approvalsOnly)return;const ctrl=new AbortController();async function load(){const response=await fetch(base+'?week='+week,{signal:ctrl.signal});if(!response.ok)throw Error();const data=await response.json();if(ctrl.signal.aborted)return;ready(week);plan(data.schedule);setHistory(data.history);setTarget(data.targetMinutes);setMine(data.mine);const found=(data.mine as Sheet[]).find(x=>x.week===week);const saved:Line[]=found?JSON.parse(found.lines):[]
 setLines(days(week).map(d=>{const s=saved.find(x=>x.date===d.date);return s?{date:d.date,billable:s.billable,internal:s.internal,note:s.note}:d}))}void load().catch(()=>{if(!ctrl.signal.aborted)setMessage('Timesheets unavailable')});return ()=>ctrl.abort()},[version,week,approvalsOnly])
 async function write(path:string,payload:unknown){if(busy)return;if(path&&dirty){setMessage("Save your own draft before updating another record.");return}saving(true);try{const response=await fetch(base+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)});if(!response.ok){const body=await response.json();throw Error(body.error)}if(!path){change(false);ready('')}setMessage('Timesheet saved');refresh(n=>n+1);window.dispatchEvent(new Event('pulse-data-change'))}catch(e){setMessage(e instanceof Error?e.message:'Could not save')}finally{saving(false)}}
 const logged=lines.reduce((sum,d)=>sum+d.internal+d.billable,0)
 const goal=current?.target_minutes??target??0
 const invalid=lines.some(d=>d.internal<0||d.billable<0||!Number.isInteger(d.internal)||!Number.isInteger(d.billable)||d.internal+d.billable>1440)
 return <section id="weekly-time" className="panel mt-5"><p role="status">{message}</p>{!approvalsOnly&&<>
 <div className="spread"><h2>{dateText(week)} – {dateText(offset(week,6))}</h2>
 <div><button onClick={()=>move(offset(week,-7))}>Previous week</button><button onClick={()=>move(monday())}>Current week</button><button onClick={()=>move(offset(week,7))}>Next week</button></div></div>
 <label>Week starting (Monday)<input type="date" value={week} onChange={e=>move(e.target.value)}/></label>
 {loaded!==week?<p role="status">Loading week…</p>:<>
 <dl className="figures">{Object.entries({'Time logged':hours(logged),'Weekly target':hours(goal),'Remaining':hours(Math.max(0,goal-logged))}).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
 <progress className="meter" aria-label="Progress toward weekly target" value={Math.min(goal,Math.max(0,logged))} max={goal||1}/>
 <div className="spread"><Status value={current?.state??'draft'}/><small>{current?.state??'New draft'} · {goal} target minutes</small></div>
 {current?.feedback&&<p className="guide">Manager feedback · {current.feedback}</p>}
 <p>Enter minutes per day. Holidays and approved leave are shown for reference.</p>
 {lines.map((d,i)=>{const info=schedule.find(v=>v.day===d.date)
 return <fieldset key={d.date} disabled={locked||busy||!info?.project} className={'time-row '+(i>4?'soft ':'')+(new Date().toISOString().slice(0,10)===d.date?'today':'')}>
 <legend className="sr-only">{dateText(d.date)}</legend>
 <div><strong>{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i]} · {dateText(d.date)}</strong><small>{info?.project?info.customer+' / '+info.project:'No allocation'}</small>
 {info?.project&&<small>{info.manager} · {info.required?'Required':'Optional'}</small>}
 {!!info?.holiday&&<Status value={info.holiday}/>}{!!info?.away&&<Status value="Approved leave"/>}</div>
 {(['internal','billable','note'] as const).map(key=><label key={key}>{key==='note'?'Activity':key==='internal'?'Non-billable':'Billable'}<input aria-label={d.date+' '+key} disabled={key==='billable'&&!!info?.internal} type={key==='note'?'text':'number'} min="0" max="1440" maxLength={600} value={d[key]} onChange={e=>{change(true);const v=key==='note'?e.target.value:Number(e.target.value);setLines(rows=>rows.map((r,j)=>j===i?{...r,[key]:v}:r))}}/></label>)}
 <strong>{hours(d.internal+d.billable)}</strong></fieldset>})}
 {invalid&&<p role="alert">Use whole minutes between zero and 1,440 per day across both columns.</p>}
 {!locked&&<div className="time-actions">{[false,true].map(submit=><button key={String(submit)} disabled={!logged||invalid||busy} className={submit?'retry':''} onClick={()=>void write('',{week,lines:lines.filter(l=>l.billable+l.internal>0),revision:current?.revision??0,submit})}>{submit?'Submit week':'Save draft'}</button>)}</div>}</>}
 {admin&&<details><summary>Configure weekly target</summary><form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void write('/target',{week:f.get('week'),minutes:Number(f.get('minutes'))})}}>
 <label>Target effective Monday<input type="date" required name="week"/></label><label>Weekly target minutes<input type="number" name="minutes" min="1" max="10080" required/></label>
 <button>Set weekly target</button></form></details>}
 <details><summary>Decision history</summary>{history.filter(r=>r.week===week).map(r=><p key={r.revision}>{r.created_at} UTC · {r.actor} · {r.state} {r.feedback}</p>)}</details>
 <RecordQueue<Pick<Sheet,'id'|'week'|'state'>> endpoint={base+'/history'} title="Submission history" initialSort="newest" revision={version} render={s=><button key={s.id} onClick={()=>move(s.week)}>{s.week} · {s.state}</button>}/>
 </>}{review&&<RecordQueue<Sheet> title="Timesheet approvals" endpoint={base+'/review'} revision={version} render={s=><form className="time-review" key={s.id} onSubmit={e=>{e.preventDefault();const form=e.currentTarget;const button=(e.nativeEvent as SubmitEvent).submitter;if(!(button instanceof HTMLButtonElement))return;void write('/'+s.id+'/decision',{revision:s.revision,decision:button.value,feedback:new FormData(form).get('feedback')})}}><strong>{s.name} · {s.week} · {hours((JSON.parse(s.lines) as Line[]).reduce((n,l)=>n+l.internal+l.billable,0))}</strong>{(JSON.parse(s.lines) as Line[]).map(l=><p key={l.date}>{l.date}: {hours(l.billable)} billable · {hours(l.internal)} non-billable. {l.note}</p>)}<label>Review feedback<input name="feedback"/></label><button disabled={busy} className="approve" value="approved">Approve</button><button disabled={busy} className="danger" value="returned">Return for correction</button></form>}/>}</section>
}
