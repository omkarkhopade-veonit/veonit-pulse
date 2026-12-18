import {Bell} from 'lucide-react'
import {useEffect,useRef,useState} from 'react'
import {Link,useLocation} from 'react-router'
type InboxData={items:{id:number;message:string;module:string;created_at:string;read_at:string|null}[];unread:number;news:{title:string;total:number}[]}
const endpoint='/api/v1/workforce/onboarding/notifications'
export function Inbox({workspace,approvals}:{workspace:string;approvals:boolean}){
 const dialog=useRef<HTMLDialogElement>(null),location=useLocation()
 const [data,setData]=useState<InboxData>(),[version,setVersion]=useState(0),[error,fail]=useState(false),[busy,setBusy]=useState(false)
 useEffect(()=>{
 const ctrl=new AbortController()
 const refresh=()=>setVersion(v=>v+1)
 window.addEventListener('focus',refresh)
 window.addEventListener('pulse-data-change',refresh)
 fetch(endpoint,{signal:ctrl.signal}).then(async r=>{
 if(!r.ok)throw Error()
 const next=await r.json()
 if(!ctrl.signal.aborted){setData(next);fail(false)}
 }).catch(()=>{if(!ctrl.signal.aborted){fail(true);setData(undefined)}})
 return ()=>{ctrl.abort();window.removeEventListener('focus',refresh);window.removeEventListener('pulse-data-change',refresh)}
 },[version,location.key])
 async function read(id?:number){
 setBusy(true)
 try{
 const r=await fetch(endpoint+(id?'/'+id+'/read':'/read-all'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(id?{}:{through:data?.items[0]?.id})})
 if(!r.ok)throw Error()
 window.dispatchEvent(new Event('pulse-data-change'))
 }catch{fail(true)}finally{setBusy(false)}
 }
 const count=(data?.unread??0)+(data?.news[0]?.total??0)
 const close=()=>dialog.current?.close()
 return <><button className="pulse-bell" aria-label={'Notifications, '+count+' unread'} onClick={()=>{setVersion(v=>v+1);dialog.current?.showModal()}}><Bell size={18}/>{count>0&&<b>{count}</b>}</button>
 <dialog ref={dialog} className="pulse-inbox" aria-label="Notifications">
 <div className="spread"><h2>Notifications</h2><button onClick={close}>Close</button></div>
 {error&&<p role="alert">Could not update notifications. Reopen to retry.</p>}
 {data?.news.map((n,i)=><Link key={i} className="pulse-story" onClick={close} to="/employee/announcements">New announcement · {n.title}</Link>)}
 {data&&<p>{data.unread} unread workflow updates {data.unread>0&&<button disabled={busy} onClick={()=>void read()}>Mark all updates as read</button>}</p>}
 {data&&data.items.length===0&&<p>No workflow updates yet.</p>}
 {data?.items.map(n=>{
 const slug=approvals&&n.message.includes('needs review')?'team-approvals':({'onboarding':workspace==='employee'?'profile':'onboarding','weekly-time':'timesheets','leave-requests':'leaves'}[n.module]??n.module??'dashboard')
 return <article className="pulse-story" key={n.id}><small>{n.created_at} UTC · {n.read_at?'Read':'Unread'}</small>
 <p><Link onClick={close} to={'/'+workspace+'/'+slug}>{n.message}</Link></p>
 {!n.read_at&&<button disabled={busy} onClick={()=>void read(n.id)}>Mark as read</button>}</article>})}</dialog></>
}
