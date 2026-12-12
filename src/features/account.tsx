import {Directory} from './directory'
import {useEffect,useState} from 'react'
type Department={id:number;name:string}
export function Account(){
 const [person,setPerson]=useState(''),[admin,setAdmin]=useState(false),[rows,setRows]=useState<Department[]>([]),[message,setMessage]=useState('Loading account…'),[name,setName]=useState('')
 useEffect(()=>{const controller=new AbortController()
 async function load(){
 const me=await fetch('/api/v1/workforce/me',{signal:controller.signal});if(!me.ok)throw Error('Employee sign-in required')
 const info=await me.json();setPerson(info.data.name);setAdmin(info.workspace==='admin')
 if(info.workspace==='admin'){const response=await fetch('/api/v1/workforce/departments',{signal:controller.signal});if(!response.ok)throw Error('Could not load departments');setRows((await response.json()).data)}
 setMessage('')
 }void load().catch((e:Error)=>{if(!controller.signal.aborted)setMessage(e.message)});return ()=>controller.abort()},[])
 return <><h1>{person||'Employee account'}</h1><p role="status">{message}</p>{admin&&<section className="panel"><h2>Departments</h2><ul>{rows.map(row=><li key={row.id}>{row.name}</li>)}</ul><form onSubmit={async e=>{e.preventDefault();try{const response=await fetch('/api/v1/workforce/departments',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name})});const body=await response.json();if(!response.ok)throw Error(body.error);setRows(prev=>[...prev,body.data]);setName('');setMessage('Department saved')}catch{setMessage('Department could not be saved')}}}><label>Department name<input required maxLength={100} value={name} onChange={e=>setName(e.target.value)}/></label><button className="retry">Add department</button></form></section>}{admin&&<Directory/>}</>
}
