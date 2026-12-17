import {CreateEmployee} from './create-employee'
import {Reference,Specialty} from './reference'
import {useState,useEffect,useRef} from 'react'
type Row={allocation:string;specialty:string|null;inactive_reason:string|null;id:number;active:number;number:string;name:string;email:string;departmentId:number;locationId:number;designation:string;joined_on:string|null}
type Choice={id:number;name:string}
type Context={documents?:{category:string;version:number;created_at:string;status:string}[];requirements?:{name:string;status:string}[];departments:Choice[];locations:Choice[];contact?:{phone:string;revision:number};manager?:{name:string};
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
 const [filters,setFilters]=useState(()=>location.search.slice(1))
 const [creating,setCreating]=useState(false),[view,setView]=useState(false),[total,setTotal]=useState(0)
 const [confirming,confirm]=useState(false)
 function openRecord(row:Row,readOnly:boolean,deactivate=false){
  setDirty(false);setEditError('');setContext(undefined);setView(readOnly);confirm(deactivate);edit(row)
 }
 function reset(){setFilters('');filter('');setPage(1);window.history.replaceState(null,'',location.pathname)}

 const queryKey=JSON.stringify([search,page,sort,revision,filters])
 const listState=completedQuery!==queryKey?'Loading employees':listError?'Directory unavailable':''
 useEffect(()=>{
   const controller=new AbortController()
   const params=new URLSearchParams(filters);params.set('search',search);params.set('page',String(page));params.set('limit','25');params.set('sort',sort)
   void fetch('/api/v1/workforce/employees?'+params,{signal:controller.signal}).then(async response=>{
     if(!response.ok)throw Error()
     const result=await response.json()
     if(controller.signal.aborted)return
     setTotal(result.total);setRows(result.data);setHasNext(result.hasNext);setCompletedQuery(queryKey);setListError(false)
   }).catch(()=>{if(!controller.signal.aborted){setCompletedQuery(queryKey);setListError(true)}})
   return ()=>controller.abort()
 },[search,page,sort,revision,queryKey,filters])
 return <section id="directory" className="panel mt-5"><div className="directory-title"><h2>Employee directory</h2><button className="retry" onClick={()=>setCreating(true)}>Add Employee</button></div>
 {creating&&<CreateEmployee close={()=>setCreating(false)} created={number=>{reset();setCreating(false);filter(number);refresh(n=>n+1);setStatus('Employee created. Invitation pending.');window.dispatchEvent(new Event('pulse-data-change'))}}/>}
 <p role="status">{status}</p>
 <div className="filters">
 <label>Search employees<input value={search} maxLength={100} onChange={e=>{filter(e.target.value);setPage(1)}}/></label>
 <details key={filters}><summary>Filter employees</summary><form onReset={()=>{reset()}} onSubmit={e=>{e.preventDefault();const params=new URLSearchParams()
 for(const [key,value] of new FormData(e.currentTarget))if(typeof value==='string'&&value)params.set(key,value)
 setFilters(params.toString());setPage(1)}}>
 {['department','location','customer','project'].map(k=><Reference key={k} kind={k} name={k} label={k} initial={Number(new URLSearchParams(filters).get(k))||null}/>)}
 <label>Allocation<select name="allocation" defaultValue={new URLSearchParams(filters).get('allocation')??''}><option value="">All</option>{['allocated','unallocated','internal','management'].map(k=><option key={k}>{k}</option>)}</select></label>
 <label>Employment status<select name="status" defaultValue={new URLSearchParams(filters).get('status')??''}><option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select></label>
 <button>Apply directory filters</button><button type="reset">Clear directory filters</button></form></details>
 <label>Sort employees by<select value={sort} onChange={e=>{setSort(e.target.value);setPage(1)}}><option value="name">Name</option><option value="number">Employee number</option></select></label>
 {search&&<button onClick={()=>{filter('');setPage(1)}}>Clear search</button>}
 <button onClick={reset}>Clear filters</button></div>
 <p>{total} {total===1?'employee':'employees'} {new URLSearchParams(filters).get('discipline')??new URLSearchParams(filters).get('metric')}</p>
 {listState?<p role="status">{listState}</p>:<><table><caption className="sr-only">Employee directory results</caption><thead><tr>{['Name','Number','Designation','Allocation','Status','Action'].map(label=><th key={label} scope="col">{label}</th>)}</tr></thead><tbody>{rows.map(e=><tr key={e.id}><td>{e.name}</td><td>{e.number}</td><td>{e.designation||'Unspecified'}</td><td>{e.active?e.allocation:'—'}</td><td><span className={e.active?'badge':'muted'}>{e.active?'Active':'Inactive'}</span></td><td><button onClick={()=>openRecord(e,true)}>View</button>{!!e.active&&<button aria-label={'Edit '+e.name} onClick={()=>{openRecord(e,false)}}>Edit</button>}{!!e.active&&<button onClick={()=>openRecord(e,true,true)}>Deactivate</button>}</td></tr>)}</tbody></table>
 {!rows.length&&<p>No matching employees</p>}
 <button disabled={page===1} onClick={()=>setPage(page-1)}>Previous employees</button> Page {page} <button disabled={!hasNext} onClick={()=>setPage(page+1)}>Next employees</button></>}
  {editing&&<dialog ref={dialog} className="record-editor" aria-labelledby="employee-editor-title" onCancel={event=>{event.preventDefault();cancelEdit()}}>
 <h3 id="employee-editor-title">{confirming?'Deactivate employee':view?'Employee profile':'Edit employee'}</h3><p>{editing.name} {editing.inactive_reason}</p><p>{editing.number} · {editing.email}</p>
 <form key={editing.id} onChange={()=>setDirty(true)} onSubmit={async event=>{event.preventDefault();const f=new FormData(event.currentTarget);try{const r=await fetch('/api/v1/workforce/employees/'+editing.id,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({name:f.get('name'),previousName:editing.name,active:confirming?false:!!editing.active,reason:confirming?f.get('reason'):undefined,
 contact:!confirming&&f.get('phone')&&f.get('phone')!==context?.contact?.phone?{phone:f.get('phone'),revision:context?.contact?.revision??0}:undefined,
 discipline:confirming?undefined:{previous:editing.specialty,value:String(f.get('specialty')??'').trim()||null},previousActive:!!editing.active,organization:{departmentId:Number(f.get('department')),locationId:Number(f.get('location')),designation:f.get('designation'),previousDepartment:editing.departmentId,previousLocation:editing.locationId,previousDesignation:editing.designation,employmentStart:{date:f.get('joinedOn')||null,previous:editing.joined_on}}})});if(!r.ok)throw Error();dialog.current?.close();edit(null);refresh(n=>n+1);window.dispatchEvent(new Event('pulse-data-change'));setStatus(confirming?'Employee deactivated':'Employee updated')}catch{setEditError('Update rejected. Check active assignments or reload the employee record before retrying.')}}}>
 <fieldset disabled={view&&!confirming} hidden={confirming}><label>Full name<input name="name" required defaultValue={editing.name}/></label><Specialty value={editing.specialty}/> {context&&<><label>Department<select name="department" defaultValue={editing.departmentId}>{context.departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
 <label>Office location<select name="location" defaultValue={editing.locationId}>{context.locations.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
 <label>Employment start date<input type="date" name="joinedOn" defaultValue={editing.joined_on??''}/></label><label>Designation<input name="designation" maxLength={100} defaultValue={editing.designation}/></label><label>Contact phone<input name="phone" defaultValue={context.contact?.phone} minLength={5} maxLength={30}/></label></>}</fieldset>
 {confirming&&<><p>Access ends immediately. History is retained. Relieve assignments and transfer direct reports first.</p><label>Reason<input required maxLength={300} name="reason" pattern=".*\S.*"/></label></>}
 {(!view||confirming)&&<button className="retry" disabled={!context}>{confirming?'Confirm deactivation':'Save employee changes'}</button>}<button type="button" onClick={cancelEdit}>Cancel</button></form>{editError&&<p role="alert">{editError}</p>}
 {context?<><p>Reporting manager · {context.manager?.name??'Unassigned'}</p><p>Contact · {context.contact?.phone??'Pending'}</p>
 {Object.entries({Allocations:context.allocations.map(r=>r.start+' to '+(r.end??'present')+' · '+r.project+' · '+r.manager),
 Onboarding:context.onboarding.map(r=>r.title+' · '+(r.complete?'Complete':'Pending')),
 Leave:context.leave.map(r=>r.start+' to '+r.end+' · '+r.state),Timesheets:context.time.map(r=>r.week+' · '+r.state),
 ...(context.documents?{'Document versions':context.documents.map(r=>r.category+' v'+r.version+' / '+r.status+' / '+r.created_at+' UTC')}:{}),...(context.requirements?{'Document requirements':context.requirements.map(r=>r.name+' / '+r.status)}:{}),Activity:context.activity.map(r=>r.createdAt+' UTC · '+r.event)}).map(([name,rows])=><details key={name}><summary>{name} (latest 30)</summary>{rows.length?rows.map((row,i)=><p key={i}>{row}</p>):<p>No records</p>}</details>)}</>:!editError&&<p role="status">Loading employee details</p>}</dialog>}
 </section>
}
