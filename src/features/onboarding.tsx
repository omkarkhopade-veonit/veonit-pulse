import {Journey} from './journey'
import {Reference} from './reference'
import {moduleHref} from '@/config/navigation'
import type {Workspace} from '@/config/navigation'
import {RecordQueue} from './record-queue'
import {useState,useEffect} from 'react'
type Item={id:number;name:string;title:string;complete:number;submitted_at:string|null;correction:string|null;completed_at:string|null}
type Notice={module:'onboarding'|'documents'|'leave-requests'|'weekly-time'|null;resource_id:number|null;id:number;message:string;read_at:string|null}
export function Onboarding({admin,workspace}:{admin:boolean;workspace?:Workspace}){
 const [employment,setEmployment]=useState<{joined:string|null;department:string;location:string;manager:string|null;customer:string|null;project:string|null}>()
 const [items,setItems]=useState<Item[]>([]),[inbox,setInbox]=useState<Notice[]>([]),[phone,setPhone]=useState(''),[rev,setRev]=useState(0),[stamp,refresh]=useState(0),[msg,message]=useState('')
 const [templates,setTemplates]=useState<{id:number;title:string;active:number}[]>([])
 const [invitations,setInvitations]=useState<{employee_id:number;name:string;state:string;revision:number;login_url:string|null}[]>([])
 const api='/api/v1/workforce/onboarding'
 useEffect(()=>{const c=new AbortController();fetch(api,{signal:c.signal}).then(async r=>{if(!r.ok)throw Error();const d=await r.json();setEmployment(d.employment);setItems(d.tasks);setInbox(d.inbox);setPhone(d.contact?.phone??'');setRev(d.contact?.revision??0)}).catch(()=>{if(!c.signal.aborted)message('Could not load onboarding')});return ()=>c.abort()},[stamp])
 useEffect(()=>{if(!admin)return;const ctrl=new AbortController();fetch(api+'/invitations',{signal:ctrl.signal}).then(async r=>{if(!r.ok)throw Error();setInvitations((await r.json()).data)}).catch(()=>{if(!ctrl.signal.aborted)message('Invitation list unavailable')});return ()=>ctrl.abort()},[admin,stamp])
 useEffect(()=>{if(!admin)return;const c=new AbortController();fetch(api+'/templates',{signal:c.signal}).then(async r=>{if(!r.ok)throw Error();setTemplates((await r.json()).data)}).catch(()=>{if(!c.signal.aborted)message('Templates unavailable')});return ()=>c.abort()},[admin,stamp])
 async function save(path:string,method:string,data:unknown){try{const r=await fetch(api+path,{method,headers:{'content-type':'application/json'},body:JSON.stringify(data)});if(!r.ok)throw Error();message('Saved');refresh(n=>n+1);window.dispatchEvent(new Event('pulse-data-change'))}catch{message('Could not save. Reload to check current details.')}}
 return <section id="onboarding" className="panel mt-5">{admin?<Journey admin revision={stamp}/>:<h2>Profile and onboarding</h2>}<p role="status">{msg}</p>{!admin&&workspace&&employment&&<dl className="facts">{Object.entries({Department:employment.department,Location:employment.location,'Joining date':employment.joined,'Reporting manager':employment.manager,Customer:employment.customer,Project:employment.project}).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value??'Unassigned or unrecorded'}</dd></div>)}</dl>}{!employment&&!msg&&<p role="status">Loading profile…</p>}{!admin&&<form onSubmit={e=>{e.preventDefault();void save('/contact','PUT',{phone,revision:rev})}}><label>My contact phone<input value={phone} minLength={5} pattern={String.raw`[+0-9\(\) \-]{5,30}`} title="Use 5 to 30 digits, spaces, parentheses, plus or hyphen" maxLength={30} required onChange={e=>setPhone(e.target.value)}/></label><button disabled={!employment}>Save contact details</button></form>}
 {admin&&<details><summary>New employee checklist templates</summary><form onSubmit={e=>{e.preventDefault();void save('/templates','POST',{title:new FormData(e.currentTarget).get('title')})}}><label>Template requirement<input name="title" required maxLength={160}/></label><button>Add template</button></form>{templates.map(t=><p key={t.id}>{t.title} {t.active?<button onClick={()=>void save('/templates/'+t.id+'/retire','POST',{})}>Retire template</button>:'Retired'}</p>)}</details>}
 {admin&&<form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void save('/tasks','POST',{title:f.get('title'),employeeId:Number(f.get('employeeId'))})}}><Reference name="employeeId" kind="employee" label="Checklist employee" required/><label>Checklist requirement<input name="title" required/></label><button className="retry">Assign requirement</button></form>}
 {!admin&&items.length>0&&<p>Checklist progress: {items.filter(i=>i.complete).length} of {items.length} complete</p>}
 {admin&&import.meta.env.DEV&&<details><summary>Local invitation outbox</summary>{invitations.map(i=><p key={i.employee_id}>{i.name} · {i.login_url?'Invitation generated locally':'Invitation pending'} <button onClick={()=>void save('/invitations/'+i.employee_id+'/capture','POST',{revision:i.revision})}>{i.login_url?'Regenerate locally':'Generate preview'}</button></p>)}</details>}
 <RecordQueue<Item & {employee:string}> title="Onboarding checklist" revision={stamp} endpoint={api+'/checklist'} render={i=><article><strong>{i.employee} / {i.title}</strong>
 {!admin&&!i.complete&&!i.submitted_at&&/profile/i.test(i.title)&&<p>Check your employment and contact details above. Submit to confirm they are correct.</p>}<p>{i.complete?'Complete':i.submitted_at?'Awaiting review':'Outstanding'} {i.completed_at??i.submitted_at} {i.correction}</p>
 {!admin&&!i.complete&&!i.submitted_at&&<button onClick={()=>void save('/tasks/'+i.id+'/submit','POST',{})}>Submit for checklist review</button>}
 {admin&&!!i.submitted_at&&!i.complete&&<button className="approve" onClick={()=>void save('/tasks/'+i.id+'/verify','POST',{})}>Confirm completion</button>}
 {admin&&!!i.submitted_at&&!i.complete&&<form onSubmit={e=>{e.preventDefault();void save('/tasks/'+i.id+'/return','POST',{reason:new FormData(e.currentTarget).get('reason')})}}>
 <label>Checklist correction<input required maxLength={300} name="reason"/></label><button>Return checklist item</button></form>}
 </article>}/>
 <h3>Notifications</h3>{inbox.map(n=><p key={n.id}>{n.message} {n.module&&<a href={moduleHref(workspace,n.module)}>Open {{onboarding:'checklist',documents:'documents','leave-requests':'leave requests','weekly-time':'weekly time'}[n.module]}</a>} {n.read_at?'Read':<button onClick={()=>void save('/notifications/'+n.id+'/read','POST',{})}>Mark notification read</button>}</p>)}</section>
}
