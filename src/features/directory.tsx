import {useState,useEffect,useRef} from 'react'
type Row={id:number;active:number;number:string;name:string;email:string;departmentId:number;locationId:number;designation:string;joined_on:string|null}
type Choice={id:number;name:string}
type Context={documents?:{category:string;version:number;created_at:string;status:string}[];requirements?:{name:string;status:string}[];departments:Choice[];locations:Choice[];contact?:{phone:string};manager?:{name:string};
 allocations:{project:string;manager:string;start:string;end:string|null}[];onboarding:{title:string;complete:number}[];
 leave:{start:string;end:string;state:string}[];time:{week:string;state:string}[];activity:{event:string;createdAt:string}[]}
export function Directory(){
 const [editing,edit]=useState<Row|null>(null),[search,filter]=useState('')
 const [rows,setRows]=useState<Row[]>([]),[status,setStatus]=useState(''),[revision,refresh]=useState(0)
 const dialog=useRef<HTMLDialogElement>(null)
 const [dirty,setDirty]=useState(false),[editError,setEditError]=useState('')
 const [context,setContext]=useState<Context>()
 useEffect(()=>{
   if(!editing)return
   const ctrl=new AbortController()
   fetch('/api/v1/workforce/employees/'+editing.id+'/context',{signal:ctrl.signal}).then(async response=>{
     if(!response.ok)throw Error()
     const data=await response.json()
     if(!ctrl.signal.aborted)setContext(data)
   }).catch(()=>{if(!ctrl.signal.aborted)setEditError('Employee details unavailable. Close and reopen the record to retry.')})
   return ()=>ctrl.abort()
 },[editing])

 useEffect(()=>{if(editing)dialog.current?.showModal()},[editing])
 function cancelEdit(){
   if(dirty&&!window.confirm('Discard unsaved employee changes?'))return
   dialog.current?.close()
   edit(null)
 }
 const [page,setPage]=useState(1),[sort,setSort]=useState('name'),[hasNext,setHasNext]=useState(false)
 const [completedQuery,setCompletedQuery]=useState(''),[listError,setListError]=useState(false)
 const [filters,setFilters]=useState('')
 const queryKey=JSON.stringify([search,page,sort,revision,filters])
 const listState=completedQuery!==queryKey?'Loading employees':listError?'Directory unavailable':''
 useEffect(()=>{
   const controller=new AbortController()
   const params=new URLSearchParams(filters);params.set('search',search);params.set('page',String(page));params.set('limit','25');params.set('sort',sort)
   void fetch('/api/v1/workforce/employees?'+params,{signal:controller.signal}).then(async response=>{
     if(!response.ok)throw Error()
     const result=await response.json()
     if(controller.signal.aborted)return
     setRows(result.data);setHasNext(result.hasNext);setCompletedQuery(queryKey);setListError(false)
   }).catch(()=>{if(!controller.signal.aborted){setCompletedQuery(queryKey);setListError(true)}})
   return ()=>controller.abort()
 },[search,page,sort,revision,queryKey,filters])
 return <section id="directory" className="panel mt-5"><h2>Employee directory</h2>
 <label>Search employees<input value={search} maxLength={100} onChange={e=>{filter(e.target.value);setPage(1)}}/></label>
 <details><summary>Filter employees</summary><form onReset={()=>{setFilters('');setPage(1)}} onSubmit={e=>{e.preventDefault();const params=new URLSearchParams()
 for(const [key,value] of new FormData(e.currentTarget))if(typeof value==='string'&&value)params.set(key,value)
 setFilters(params.toString());setPage(1)}}>
 {['department','location','customer','project'].map(k=><label key={k}>{k} reference ID<input type="number" name={k} min="1"/></label>)}
 <label>Employment status<select name="status"><option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select></label>
 <button>Apply directory filters</button><button type="reset">Clear directory filters</button></form></details>
 <label>Sort employees by<select value={sort} onChange={e=>{setSort(e.target.value);setPage(1)}}><option value="name">Name</option><option value="number">Employee number</option></select></label>
 {search&&<button onClick={()=>{filter('');setPage(1)}}>Clear search</button>}
 {listState?<p role="status">{listState}</p>:<><table><caption className="sr-only">Employee directory results</caption><thead><tr>{['Name','Number','Status','Action'].map(label=><th key={label} scope="col">{label}</th>)}</tr></thead><tbody>{rows.map(e=><tr key={e.id}><td>{e.name}</td><td>{e.number}</td><td>{e.active?'Active':'Inactive'}</td><td><button aria-label={'Edit '+e.name} onClick={()=>{setDirty(false);setEditError('');setContext(undefined);edit(e)}}>Edit</button></td></tr>)}</tbody></table>
 {!rows.length&&<p>No matching employees</p>}
 <button disabled={page===1} onClick={()=>setPage(page-1)}>Previous employees</button> Page {page} <button disabled={!hasNext} onClick={()=>setPage(page+1)}>Next employees</button></>}
  {editing&&<dialog ref={dialog} className="record-editor" aria-labelledby="employee-editor-title" onCancel={event=>{event.preventDefault();cancelEdit()}}>
 <h3 id="employee-editor-title">Edit employee</h3><p>{editing.number} · {editing.email}</p>
 <form key={editing.id} onChange={()=>setDirty(true)} onSubmit={async event=>{event.preventDefault();const f=new FormData(event.currentTarget);try{const r=await fetch('/api/v1/workforce/employees/'+editing.id,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({name:f.get('name'),previousName:editing.name,active:f.has('active'),previousActive:!!editing.active,organization:{departmentId:Number(f.get('department')),locationId:Number(f.get('location')),designation:f.get('designation'),previousDepartment:editing.departmentId,previousLocation:editing.locationId,previousDesignation:editing.designation,employmentStart:{date:f.get('joinedOn')||null,previous:editing.joined_on}}})});if(!r.ok)throw Error();dialog.current?.close();edit(null);refresh(n=>n+1);window.dispatchEvent(new Event('pulse-data-change'));setStatus('Employee updated')}catch{setEditError('Update rejected. Check active assignments or reload the employee record before retrying.')}}}>
 <label>Edit name<input name="name" required defaultValue={editing.name}/></label><label>Active account<input type="checkbox" name="active" defaultChecked={!!editing.active}/></label> {context&&<><label>Department<select name="department" defaultValue={editing.departmentId}>{context.departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
 <label>Office location<select name="location" defaultValue={editing.locationId}>{context.locations.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
 <label>Employment start date<input type="date" name="joinedOn" defaultValue={editing.joined_on??''}/></label><label>Designation<input name="designation" maxLength={100} defaultValue={editing.designation}/></label></>}
 <button disabled={!context}>Save employee changes</button><button type="button" onClick={cancelEdit}>Cancel</button></form>{editError&&<p role="alert">{editError}</p>}
 {context?<><p>Reporting manager · {context.manager?.name??'Unassigned'}</p><p>Contact · {context.contact?.phone??'Pending'}</p>
 {Object.entries({Allocations:context.allocations.map(r=>r.start+' to '+(r.end??'present')+' · '+r.project+' · '+r.manager),
 Onboarding:context.onboarding.map(r=>r.title+' · '+(r.complete?'Complete':'Pending')),
 Leave:context.leave.map(r=>r.start+' to '+r.end+' · '+r.state),Timesheets:context.time.map(r=>r.week+' · '+r.state),
 ...(context.documents?{'Document versions':context.documents.map(r=>r.category+' v'+r.version+' / '+r.status+' / '+r.created_at+' UTC')}:{}),...(context.requirements?{'Document requirements':context.requirements.map(r=>r.name+' / '+r.status)}:{}),Activity:context.activity.map(r=>r.createdAt+' UTC · '+r.event)}).map(([name,rows])=><details key={name}><summary>{name} (latest 30)</summary>{rows.length?rows.map((row,i)=><p key={i}>{row}</p>):<p>No records</p>}</details>)}</>:!editError&&<p role="status">Loading employee details</p>}</dialog>}
 <form className="grid gap-2 mt-4" onSubmit={async event=>{event.preventDefault();const form=event.currentTarget;const input=Object.fromEntries(new FormData(form));try{const response=await fetch('/api/v1/workforce/employees',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...input,management:input.management==='on',departmentId:Number(input.departmentId),locationId:Number(input.locationId),managerId:Number(input.managerId)})});if(!response.ok)throw Error();setStatus('Employee created. Invitation queued locally.');form.reset();refresh(n=>n+1);window.dispatchEvent(new Event('pulse-data-change'))}catch{setStatus('Creation failed. Check identifiers and unique details.')}}}>
 {Object.entries({name:'Employee name',number:'Employee number',email:'Corporate email',departmentId:'Department ID',locationId:'Location ID',managerId:'Internal RM ID'}).map(([key,label])=><label key={key}>{label}<input className="border rounded ml-2" required name={key} type={key.endsWith('Id')?'number':key==='email'?'email':'text'}/></label>)}<label><input type="checkbox" name="management"/>Management or Board (permanently non-billable)</label><button className="retry">Create employee</button></form><p role="status">{status}</p></section>
}
