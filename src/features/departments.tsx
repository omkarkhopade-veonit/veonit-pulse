import {useEffect,useState} from 'react'
type Department={id:number;name:string}
export function Departments(){
 const [rows,setRows]=useState<Department[]>([]),[name,setName]=useState(''),[message,setMessage]=useState('Loading departments?')
 useEffect(()=>{const ctrl=new AbortController()
 fetch('/api/v1/workforce/departments',{signal:ctrl.signal}).then(async r=>{if(!r.ok)throw Error();setRows((await r.json()).data);setMessage('')}).catch(()=>{if(!ctrl.signal.aborted)setMessage('Could not load departments')})
 return ()=>ctrl.abort()},[])
 return <section id="departments" className="panel"><h2>Departments</h2><p role="status">{message}</p><ul>{rows.map(row=><li key={row.id}>{row.name}</li>)}</ul><form onSubmit={async e=>{e.preventDefault();try{const response=await fetch('/api/v1/workforce/departments',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name})});const body=await response.json();if(!response.ok)throw Error(body.error);setRows(prev=>[...prev,body.data]);setName('');setMessage('Department saved');window.dispatchEvent(new Event('pulse-data-change'))}catch{setMessage('Department could not be saved')}}}><label>Department name<input required maxLength={100} value={name} onChange={e=>setName(e.target.value)}/></label><button className="retry">Add department</button></form></section>
}
