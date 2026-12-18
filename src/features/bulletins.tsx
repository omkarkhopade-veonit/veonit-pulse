import {Reference} from './reference'
import {RecordQueue} from './record-queue'
import {useState,type FormEvent} from 'react'
type Post={readers?:number;id:number;has_successor?:number;edition:number;previous_id?:number|null;kind:string;title:string;body:string;starts:string;expires:string|null;department_id:number|null;revision:number;state:string;read_at:string|null}
const api='/api/v1/workforce/publications'
export function Bulletins({admin,kind}:{admin:boolean;kind?:'policy'|'announcement'}){
 const [busy,setBusy]=useState(false)
 const [revision,refresh]=useState(0),[message,setMessage]=useState(''),[edit,setEdit]=useState<Post|null>(null)
 async function mutate(path:string,method:string,body:unknown,version?:number){if(busy)return false;setBusy(true);try{const r=await fetch(api+path,{method,headers:{'content-type':'application/json',...(version?{'If-Match':String(version)}:{})},body:JSON.stringify(body)});if(!r.ok)throw Error();refresh(n=>n+1);window.dispatchEvent(new Event('pulse-data-change'));setMessage('Saved');return true}catch{setMessage('Could not save. Check the dates, audience and current state.');return false}finally{setBusy(false)}}
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();const form=e.currentTarget;const values=Object.fromEntries(new FormData(form));if(await mutate(edit?'/'+edit.id:'',edit?'PUT':'POST',{...values,departmentId:values.departmentId?Number(values.departmentId):null,expires:values.expires||null},edit?.revision)){setEdit(null);form.reset()}}
 return <section id="company-publications" className="panel mt-5"><h2>{kind?(admin?'Publishing desk':'Latest updates'):'Announcements and company policies'}</h2><p role="status">{message}</p>{admin&&<form key={edit?.id??'new'} className="grid gap-2" onSubmit={submit}>
 {kind?<input type="hidden" name="kind" value={kind}/>:<label>Publication type<select name="kind" defaultValue={edit?.kind}><option value="announcement">Announcement</option><option value="policy">Company policy</option></select></label>}
 <label>Publication title<input required name="title" maxLength={160} defaultValue={edit?.title}/></label><label>Publication text<textarea required name="body" defaultValue={edit?.body}/></label>
 <Reference name="departmentId" kind="department" label="Audience department" initial={edit?.department_id}/>
 <label>Publish from<input required type="date" name="starts" defaultValue={edit?.starts}/></label><label>Expiry date<input type="date" name="expires" defaultValue={edit?.expires??''}/></label><button disabled={busy} className="retry">Save draft</button>{edit&&<button disabled={busy} type="button" onClick={()=>setEdit(null)}>Cancel edit</button>}</form>}
 <RecordQueue<Post> title="Policy and announcement library" endpoint={api+(admin?'/editor-list':'/library')+(kind?'/'+kind:'')} initialSort="newest" revision={revision} render={p=><article className="pulse-story" key={p.id}><small>{p.kind}{p.kind==='policy'?' v'+p.edition:''} · {admin?p.state:p.read_at?'Read':'Unread'}</small><h3>{p.title}</h3><p className="whitespace-pre-wrap">{p.body}</p><small>{p.starts}{admin&&p.state!=='draft'&&' · Read receipts '+p.readers} {p.expires&&'to '+p.expires}</small>
 {admin&&p.kind==='policy'&&p.state!=='draft'&&!p.has_successor&&<button disabled={busy} onClick={()=>void mutate('/'+p.id+'/edition','POST',{revision:p.revision})}>Create next policy edition</button>}
 {admin&&p.state==='draft'&&<button disabled={busy} onClick={()=>setEdit(p)}>Edit draft</button>}{admin&&p.state!=='archived'&&<button disabled={busy} onClick={()=>void mutate('/'+p.id+'/state','POST',{revision:p.revision,state:p.state==='draft'?'published':'archived'})}>{p.state==='draft'?'Publish':'Archive'}</button>}
 {!admin&&p.kind==='policy'&&<a href={api+'/'+p.id+'/download'}>Download policy</a>}{!admin&&!p.read_at&&<button disabled={busy} onClick={()=>void mutate('/'+p.id+'/read','POST',{})}>Mark as read</button>}</article>}/></section>
}
