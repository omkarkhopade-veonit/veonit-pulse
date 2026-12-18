import {useEffect,useState} from 'react'
type Choice={id:number;name:string;number?:string;active?:number}
type Options=Record<string,Choice[]>
let pending:Promise<Options>|undefined
function choices(){
 if(!pending) pending=fetch('/api/v1/workforce/employees/choices').then(async response=>{
  if(!response.ok)throw Error()
  return response.json()
 }).finally(()=>{pending=undefined})
 return pending
}
export function Reference({kind,name,label,required=false,initial,all=false}:{kind:string;name:string;label:string;required?:boolean;initial?:number|null;all?:boolean}){
 const [query,search]=useState("")
 const [rows,setRows]=useState<Choice[]>(),[failed,setFailed]=useState(false)
 useEffect(()=>{
  let live=true
  choices().then(data=>{if(live)setRows(data[kind].filter(r=>all||r.active!==0))}).catch(()=>{if(live)setFailed(true)})
  return ()=>{live=false}
 },[kind,all])
 return <>{rows&&rows.length>10&&<label>Filter choices<input type="search" value={query} onChange={e=>search(e.target.value)} placeholder="Name or number" aria-label={"Filter "+kind+" choices"}/></label>}<label>{label}
 <select aria-label={label} key={rows?'ready':'loading'} name={name} defaultValue={initial??''} required={required}>
 <option value="">{failed?'Reload to retry':!rows?'Loading…':required?'Select '+label.toLowerCase():'All'}</option>
 {rows?.filter(r=>!query||(r.name+" "+(r.number??"")).toLowerCase().includes(query.toLowerCase())).map(r=><option key={r.id} value={r.id}>{r.name}{r.number?' · '+r.number:''}</option>)}
 </select>{rows?.length===0&&<small>Ask an administrator to configure {label.toLowerCase()} first.</small>}</label></>
}
export function Specialty({value}:{value?:string|null}){
 return <label>Technology or operations<input name="specialty" maxLength={100} defaultValue={value??''} placeholder="Unclassified" list="disciplines"/>
 <datalist id="disciplines">{['Software Development','Manual Testing','QA Automation','Data Engineering','DevOps','Salesforce','ServiceNow','Databricks','Human Resources','Administration','Internal Operations'].map(s=><option key={s}>{s}</option>)}</datalist></label>
}
