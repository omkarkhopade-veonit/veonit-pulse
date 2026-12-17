import {Reference} from './reference'
import {useEffect,useState} from 'react'

type Result={summary:{entries:number;internal:number;billable:number};rows:{day:string;employee:string;customer:string;project:string;state:string;billable:number;internal:number}[]}
export function TimeReport(){
 const [filters,setFilters]=useState(''),[page,setPage]=useState(1),[version,refresh]=useState(0)
 const [response,setResponse]=useState<{key:string;data?:Result}>()
 const key=JSON.stringify([filters,page,version])
 useEffect(()=>{
   const ctrl=new AbortController()
   const params=new URLSearchParams(filters)
   params.set('page',String(page))
   fetch('/api/v1/workforce/administration/time-report?'+params,{signal:ctrl.signal}).then(async r=>{
     if(!r.ok)throw Error()
     const data=await r.json()
     if(!ctrl.signal.aborted)setResponse({key,data})
   }).catch(()=>{if(!ctrl.signal.aborted)setResponse({key})})
   return ()=>ctrl.abort()
 },[filters,page,key])
 const data=response?.key===key?response.data:undefined
 return <details><summary>Time entries by employee and project</summary>
 <form onSubmit={e=>{e.preventDefault();const params=new URLSearchParams()
 for(const [k,v] of new FormData(e.currentTarget))if(typeof v==='string'&&v)params.set(k,v)
 setFilters(params.toString());setPage(1);refresh(n=>n+1)
 }} onReset={()=>{setFilters('');setPage(1)}}>
 {['employee','department','customer','project'].map(k=><Reference key={k} all kind={k} name={k} label={k}/>)}
 <label>From date<input type="date" name="from"/></label><label>Through date<input type="date" name="to"/></label>
 <label>Timesheet status<select name="state"><option value="">All statuses</option>{['draft','returned','submitted','approved'].map(v=><option key={v}>{v}</option>)}</select></label>
 <button>Apply report filters</button><button type="reset">Reset report filters</button></form>
 {!data?<p role="status">{response?.key===key?'Report unavailable. Check the filters and retry.':'Loading time entries'}</p>:<>
 <p>{data.summary.entries} entries  /  {data.summary.billable} billable minutes  /  {data.summary.internal} internal minutes</p>
  {data.summary.entries<=5000?<a download href={'/api/v1/workforce/administration/time-report/export.csv?'+filters}>Export matching entries</a>:<p>Narrow the filters to export at most 5000 entries</p>}
 <div className="overflow-x-auto"><table><caption>Time entry detail</caption><thead><tr>{['Day','Employee','Customer','Project','Status','Billable minutes','Internal minutes'].map(h=><th key={h} scope="col">{h}</th>)}</tr></thead>
 <tbody>{data.rows.map((r,i)=><tr key={i}>{[r.day,r.employee,r.customer,r.project,r.state,r.billable,r.internal].map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table></div>
 {!data.rows.length&&<p>No matching entries</p>}
 {data.summary.entries>25&&<><button disabled={page===1} onClick={()=>setPage(page-1)}>Previous report page</button> Page {page} <button disabled={page*25>=data.summary.entries} onClick={()=>setPage(page+1)}>Next report page</button></>}
 </>}</details>
}

