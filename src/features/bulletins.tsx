import {useEffect,useState,type FormEvent} from 'react'
type Post={id:number;kind:string;title:string;body:string;starts:string;expires:string|null;department_id:number|null;revision:number;state:string;read_at:string|null}
const api='/api/v1/workforce/publications'
export function Bulletins({admin}:{admin:boolean}){
 const [posts,setPosts]=useState<Post[]>([]),[revision,refresh]=useState(0),[message,setMessage]=useState(''),[edit,setEdit]=useState<Post|null>(null),[query,search]=useState('')
 useEffect(()=>{const c=new AbortController();fetch(api+(admin?'/manage':''),{signal:c.signal}).then(async r=>{if(!r.ok)throw Error();setPosts((await r.json()).data)}).catch(()=>{if(!c.signal.aborted)setMessage('Library unavailable')});return ()=>c.abort()},[admin,revision])
 async function mutate(path:string,method:string,body:unknown,version?:number){try{const r=await fetch(api+path,{method,headers:{'content-type':'application/json',...(version?{'If-Match':String(version)}:{})},body:JSON.stringify(body)});if(!r.ok)throw Error();refresh(n=>n+1);window.dispatchEvent(new Event('pulse-data-change'));setMessage('Saved');return true}catch{setMessage('Could not save. Check the dates, audience and current state.');return false}}
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();const form=e.currentTarget;const values=Object.fromEntries(new FormData(form));if(await mutate(edit?'/'+edit.id:'',edit?'PUT':'POST',{...values,departmentId:values.departmentId?Number(values.departmentId):null,expires:values.expires||null},edit?.revision)){setEdit(null);form.reset()}}
 return <section id="company-publications" className="panel mt-5"><h2>Announcements and company policies</h2><p role="status">{message}</p>{admin&&<form key={edit?.id??'new'} className="grid gap-2" onSubmit={submit}>
 <label>Publication type<select name="kind" defaultValue={edit?.kind}><option value="announcement">Announcement</option><option value="policy">Company policy</option></select></label>
 <label>Publication title<input required name="title" maxLength={160} defaultValue={edit?.title}/></label><label>Publication text<textarea required name="body" defaultValue={edit?.body}/></label>
 <label>Audience department ID (blank for all)<input type="number" name="departmentId" defaultValue={edit?.department_id??''}/></label>
 <label>Publish from<input required type="date" name="starts" defaultValue={edit?.starts}/></label><label>Expiry date<input type="date" name="expires" defaultValue={edit?.expires??''}/></label><button className="retry">Save draft</button>{edit&&<button type="button" onClick={()=>setEdit(null)}>Cancel edit</button>}</form>}
 <label>Search library<input value={query} onChange={e=>search(e.target.value)}/></label>
 {posts.filter(p=>p.title.toLowerCase().includes(query.toLowerCase())).map(p=><article className="border-t py-3" key={p.id}><small>{p.kind} · {admin?p.state:p.read_at?'Read':'Unread'}</small><h3>{p.title}</h3><p className="whitespace-pre-wrap">{p.body}</p><small>{p.starts} {p.expires&&'to '+p.expires}</small>
 {admin&&p.state==='draft'&&<button onClick={()=>setEdit(p)}>Edit draft</button>}{admin&&p.state!=='archived'&&<button onClick={()=>void mutate('/'+p.id+'/state','POST',{revision:p.revision,state:p.state==='draft'?'published':'archived'})}>{p.state==='draft'?'Publish':'Archive'}</button>}
 {!admin&&p.kind==='policy'&&<a href={api+'/'+p.id+'/download'}>Download policy</a>}{!admin&&!p.read_at&&<button onClick={()=>void mutate('/'+p.id+'/read','POST',{})}>Mark as read</button>}</article>)}</section>
}
