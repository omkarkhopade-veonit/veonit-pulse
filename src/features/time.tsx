import {RecordQueue} from './record-queue'
import {useState,useEffect} from 'react'
type Line={date:string;internal:number;billable:number;note:string}
type Sheet={id:number;week:string;lines:string;revision:number;state:string;feedback:string|null;name?:string;target_minutes:number}
const base='/api/v1/workforce/time'
function monday(){const date=new Date();date.setUTCDate(date.getUTCDate()-(date.getUTCDay()+6)%7);return date.toISOString().slice(0,10)}
function days(week:string){return Array.from({length:7},(_,i)=>({date:new Date(Date.parse(week)+i*86400000).toISOString().slice(0,10),internal:0,billable:0,note:''}))}
export function WeeklyTime({admin,review=true,approvalsOnly=false}:{admin:boolean;review?:boolean;approvalsOnly?:boolean}){
 const [history,setHistory]=useState<{week:string;revision:number;state:string;actor:string;created_at:string;feedback:string|null}[]>([])
 const [target,setTarget]=useState<number>()
 const [week,setWeek]=useState(monday),[lines,setLines]=useState(()=>days(monday())),[mine,setMine]=useState<Sheet[]>([]),[message,setMessage]=useState(''),[version,refresh]=useState(0)
 const current=mine.find(r=>r.week===week),locked=current?.state==='approved'||current?.state==='submitted'
 useEffect(()=>{const ctrl=new AbortController();async function load(){const response=await fetch(base+'?week='+week,{signal:ctrl.signal});if(!response.ok)throw Error();const data=await response.json();setHistory(data.history);setTarget(data.targetMinutes);setMine(data.mine);const found=(data.mine as Sheet[]).find(x=>x.week===week);const saved:Line[]=found?JSON.parse(found.lines):[]
 setLines(days(week).map(d=>{const s=saved.find(x=>x.date===d.date);return s?{date:d.date,billable:s.billable,internal:s.internal,note:s.note}:d}))}void load().catch(()=>{if(!ctrl.signal.aborted)setMessage('Timesheets unavailable')});return ()=>ctrl.abort()},[version,week])
 async function write(path:string,payload:unknown){try{const response=await fetch(base+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)});if(!response.ok){const body=await response.json();throw Error(body.error)}setMessage('Timesheet saved');refresh(n=>n+1);window.dispatchEvent(new Event('pulse-data-change'))}catch(e){setMessage(e instanceof Error?e.message:'Could not save')}}
 return <section id="weekly-time" className="panel mt-5"><h2>Weekly timesheet</h2>{!approvalsOnly&&<><label>Week starting (Monday)<input type="date" value={week} onChange={e=>{if(e.target.value&&new Date(e.target.value).getUTCDay()===1)setWeek(e.target.value)}}/></label>
 <p>{current?.state??'New draft'} · {current?.target_minutes??target??'Loading'} target minutes</p><p>{current?.feedback}</p><p role="status">{message}</p>
 {lines.map((d,i)=><fieldset key={d.date} disabled={locked} className="border-t py-2"><legend>{d.date}</legend>{(['internal','billable','note'] as const).map(key=><label key={key}>{key==='note'?'Work notes':key+' minutes'}<input aria-label={d.date+' '+key} type={key==='note'?'text':'number'} min="0" max="1440" value={d[key]} onChange={e=>setLines(rows=>rows.map((v,j)=>j===i?{...v,[key]:key==='note'?e.target.value:Number(e.target.value)}:v))}/></label>)}</fieldset>)}
 {!locked&&[false,true].map(submit=><button key={String(submit)} className="retry" onClick={()=>void write('',{week,lines:lines.filter(l=>l.billable+l.internal>0),revision:current?.revision??0,submit})}>{submit?'Submit week':'Save draft'}</button>)}
 {admin&&<details><summary>Configure weekly target</summary><form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void write('/target',{week:f.get('week'),minutes:Number(f.get('minutes'))})}}>
 <label>Target effective Monday<input type="date" required name="week"/></label><label>Weekly target minutes<input type="number" name="minutes" min="1" max="10080" required/></label>
 <button>Set weekly target</button></form></details>}
 <details><summary>Decision history</summary>{history.filter(r=>r.week===week).map(r=><p key={r.revision}>{r.created_at} UTC · {r.actor} · {r.state} {r.feedback}</p>)}</details>
 <RecordQueue<Pick<Sheet,'id'|'week'|'state'>> endpoint={base+'/history'} title="Submission history" initialSort="newest" revision={version} render={s=><button key={s.id} onClick={()=>setWeek(s.week)}>{s.week} · {s.state}</button>}/>
 </>}{review&&<RecordQueue<Sheet> title="Timesheet approvals" endpoint={base+'/review'} revision={version} render={s=><form key={s.id} onSubmit={e=>{e.preventDefault();const form=e.currentTarget;const button=(e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement;void write('/'+s.id+'/decision',{revision:s.revision,decision:button.value,feedback:new FormData(form).get('feedback')})}}><strong>{s.name} · {s.week}</strong>{(JSON.parse(s.lines) as Line[]).map(l=><p key={l.date}>{l.date}: {l.billable} billable minutes, {l.internal} non-billable minutes. {l.note}</p>)}<label>Review feedback<input name="feedback"/></label><button className="approve" value="approved">Approve</button><button className="danger" value="returned">Return for correction</button></form>}/>}</section>
}
