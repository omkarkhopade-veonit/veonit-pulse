import {Reference} from './reference'
import {useEffect,useState} from 'react'
const reports={
 workforce:['Workforce','Employment start date. Quantity counts employees.'],
 allocations:['Allocations','Allocation start date. Quantity counts assignments.'],
 leave:['Leave requests','Request start date. Quantity totals recorded working days across the selected statuses.'],
 adjustments:['Paid leave adjustments','Adjustment date. Quantity totals signed changes in days.'],
 compliance:['Missing mandatory time','Previous completed workweek only. Quantity counts active employees missing a required submission.'],
 onboarding:['Onboarding','Latest submission or completion date. Outstanding items can have no date. Quantity counts items.']
} as const
type Kind=keyof typeof reports
type Row={id:number;employee:string;department:string;customer:string|null;project:string|null;day:string|null;state:string;quantity:number}
export function OperationalReports(){
 const [kind,setKind]=useState<Kind>('workforce'),[filters,setFilters]=useState(''),[page,setPage]=useState(1)
 const params=new URLSearchParams(filters)
 params.set('report',kind);params.set('page',String(page))
 const key=params.toString(),url='/api/v1/workforce/administration/operational'
 const [result,setResult]=useState<{key:string;data?:{summary:{records:number;total:number};rows:Row[]}}>()
 useEffect(()=>{
  const ctrl=new AbortController()
  fetch(url+'?'+key,{signal:ctrl.signal}).then(async r=>{if(!r.ok)throw Error();const data=await r.json();if(!ctrl.signal.aborted)setResult({key,data})})
   .catch(()=>{if(!ctrl.signal.aborted)setResult({key})})
  return ()=>ctrl.abort()
 },[key])
 const data=result?.key===key?result.data:undefined
 return <details><summary>Operational reports</summary><label>Operational report<select aria-label="Operational report" value={kind} onChange={e=>{
 const next=Object.keys(reports).find((k):k is Kind=>k===e.target.value)
 if(next){setKind(next);setFilters('');setPage(1)}
 }}>{Object.entries(reports).map(([k,[label]])=><option value={k} key={k}>{label}</option>)}</select></label>
 <p>{reports[kind][1]} Department is current. Dates are inclusive.</p>
 <form key={kind} onReset={()=>{setFilters('');setPage(1)}} onSubmit={e=>{e.preventDefault();const q=new URLSearchParams()
 for(const [k,v] of new FormData(e.currentTarget))if(typeof v==='string'&&v.trim())q.set(k,v.trim())
 setFilters(q.toString());setPage(1)}}>
 {(kind==='allocations'?['employee','department','project','customer']:['employee','department']).map(k=><Reference key={k} all kind={k} name={k} label={k}/>)}
 <label>Report state<input name="state" maxLength={32}/></label><label>Start of range<input type="date" name="from"/></label><label>End of range<input type="date" name="to"/></label>
 <button>Apply filters</button><button type="reset">Clear filters</button></form>
 {result?.key!==key?<p role="status">Loading report</p>:!data?<p role="alert">Report unavailable. Check the filter values.</p>:<>
 <p>{data.summary.records} records / total {data.summary.total}</p>
 {data.summary.records<=5000&&<a download href={url+'/export.csv?'+key}>Export filtered report</a>}
 {data.rows.length?<div className="overflow-x-auto"><table><caption>{reports[kind][0]}</caption><thead><tr>{['Employee','Department','Date','Project','Status','Quantity'].map(h=><th key={h} scope="col">{h}</th>)}</tr></thead>
 <tbody>{data.rows.map(r=><tr key={r.id}><td>{r.employee}</td><td>{r.department}</td><td>{r.day??'Unavailable'}</td><td>{[r.customer,r.project].filter(Boolean).join(' / ')||'—'}</td><td>{r.state}</td><td>{r.quantity}</td></tr>)}</tbody></table></div>:<p>No matching records</p>}
 {data.summary.records>25&&<><button disabled={page===1} onClick={()=>setPage(page-1)}>Previous results</button> Page {page} <button disabled={page*25>=data.summary.records} onClick={()=>setPage(page+1)}>Next results</button></>}</>}</details>
}
