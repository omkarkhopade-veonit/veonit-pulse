import {useState} from 'react'
import {RecordQueue} from './record-queue'
export function OrganizationRecords({master,onSaved,externalRevision=0}:{master:string;onSaved?:()=>void;externalRevision?:number}){
 const [selected,select]=useState<{id:number;name:string;archived:number}|null>(null)
 const [revision,refresh]=useState(0),[message,setMessage]=useState('')
 const url='/api/v1/workforce/administration'
 return <><p role="status">{message}</p>
 <RecordQueue<{id:number;name:string;archived:number}> alphabetical key={master} title={master} endpoint={url+'/masters/'+master} revision={revision+externalRevision}
 render={row=><p>{row.name} · {row.archived?'Archived':'Active'} <button onClick={()=>select(row)}>Edit {row.name}</button></p>}/>
 {selected&&<form key={selected.id} onSubmit={async e=>{
   e.preventDefault();const f=new FormData(e.currentTarget)
   try{const r=await fetch(url+'/masters/'+master+'/'+selected.id,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({
     name:f.get('name'),archived:f.has('archived'),previousName:selected.name,previousArchived:!!selected.archived})})
     if(!r.ok)throw Error((await r.json()).error)
     select(null);onSaved?.();refresh(v=>v+1);setMessage('Organization record updated');window.dispatchEvent(new Event('pulse-data-change'))
   }catch(error){setMessage(error instanceof Error?error.message:'Update failed')}
 }}><label>Record name<input name="name" required maxLength={100} defaultValue={selected.name}/></label>
 <label>Archived<input name="archived" type="checkbox" defaultChecked={!!selected.archived}/></label>
 <button>Save organization record</button><button type="button" onClick={()=>select(null)}>Cancel</button></form>}</>
}
