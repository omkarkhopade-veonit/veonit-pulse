const Team=lazy(()=>import('./team').then(m=>({default:m.Team})))
const Journey=lazy(()=>import('./journey').then(m=>({default:m.Journey})))
const WorkforceSummary=lazy(()=>import('./workforce-summary').then(m=>({default:m.WorkforceSummary})))
const Departments=lazy(()=>import('./departments').then(m=>({default:m.Departments})))
import {Suspense,lazy,useEffect,useState} from 'react'
import {Link,Navigate,useParams} from 'react-router'
import {AppShell,Brand} from '@/components/layout/app-shell'
import {navigation,type Workspace} from '@/config/navigation'
const Administration=lazy(()=>import('./administration').then(m=>({default:m.Administration})))
const Onboarding=lazy(()=>import('./onboarding').then(m=>({default:m.Onboarding})))
const Documents=lazy(()=>import('./documents').then(m=>({default:m.Documents})))
const Overview=lazy(()=>import('./overview').then(m=>({default:m.Overview})))
const Leave=lazy(()=>import('./leave').then(m=>({default:m.Leave})))
const WeeklyTime=lazy(()=>import('./time').then(m=>({default:m.WeeklyTime})))
const Bulletins=lazy(()=>import('./bulletins').then(m=>({default:m.Bulletins})))
const Operations=lazy(()=>import('./operations').then(m=>({default:m.Operations})))
const Directory=lazy(()=>import('./directory').then(m=>({default:m.Directory})))

type Person={id:number;name:string;number:string;email:string}
type Access={roles:{role:string}[];leaveDepartments:{name:string}[];documentReviewer:boolean;history:{event:string;createdAt:string;metadata:string}[]}
type Session={person:Person;workspace:Workspace;access:Access}
function Settings({access,admin}:{access:Access;admin:boolean}){
 const [error,setError]=useState('')
 async function logout(){
  try{const r=await fetch('/api/v1/workforce/logout',{method:'POST'});if(!r.ok)throw Error()
   window.location.assign((await r.json()).redirect==='/cdn-cgi/access/logout'?'/cdn-cgi/access/logout':'/login')
  }catch{setError('Could not sign out. Try again.')}
 }
 return <section className="panel"><h2>My permissions</h2><p>{access.roles.map(r=>r.role).join(', ')}</p>
 <p>Leadership leave departments: {access.leaveDepartments.map(d=>d.name).join(', ')||'None'}</p>
 <p>Private document reviewer: {access.documentReviewer?'Assigned':'Unassigned'}</p>
 <details><summary>Recorded grant changes</summary>{access.history.length?access.history.map((h,i)=><p key={i}>{h.createdAt} UTC · {h.event} · {h.metadata}</p>):<p>No recorded changes.</p>}</details>
 {admin&&<><nav className="pulse-links" aria-label="Configuration"><Link to="/admin/timesheets">Weekly target</Link><Link to="/admin/holidays">Calendars</Link><Link to="/admin/leaves">Annual grants</Link><Link to="/admin/onboarding">Checklist templates</Link><Link to="/admin/reports">Organization records</Link></nav><Departments/></>}
 <button onClick={logout}>Sign out</button><p role="alert">{error}</p></section>
}
export function FunctionalWorkspace({workspace}:{workspace:Workspace}){
 const {slug='dashboard'}=useParams()
 const [session,setSession]=useState<Session>(),[failure,setFailure]=useState(''),[attempt,retry]=useState(0)
 useEffect(()=>{
  const ctrl=new AbortController()
  async function load(){
   const options={signal:ctrl.signal}
   const r=await fetch('/api/v1/workforce/session',options)
   if(r.status===403){setFailure('This account has no active internal access.');return}
   if(!r.ok)throw Error()
   if(!(await r.json()).authenticated){setFailure('sign-in');return}
   const [me,grants]=await Promise.all(['/me','/permissions'].map(path=>fetch('/api/v1/workforce'+path,options)))
   if(!me.ok||!grants.ok)throw Error()
   const identity=await me.json(),access=await grants.json()
   if(!ctrl.signal.aborted)setSession({person:identity.data,workspace:identity.workspace,access})
  }
  void load().catch(()=>{if(!ctrl.signal.aborted)setFailure('Could not load your workspace.')})
  return ()=>ctrl.abort()
 },[attempt])
 if(failure==='sign-in')return <Navigate to="/login" replace/>
 if(!session)return <main className="content"><Brand/><p role="status">{failure||'Opening your workspace…'}</p>{failure&&<button onClick={()=>{setFailure('');retry(n=>n+1)}}>Try again</button>}</main>
 const {person,access}=session,admin=session.workspace==='admin'
 if(workspace!==session.workspace)return <Navigate to={'/'+session.workspace+'/dashboard'} replace/>
 const rm=access.roles.some(r=>r.role==='rm'),canReview=rm||access.leaveDepartments.length>0
 const item=navigation[workspace].find(i=>i.slug===slug)
 if(!item||item.permission==='team.approvals'&&!canReview)return <Navigate to={'/'+workspace+'/dashboard'} replace/>
 function module(){
  switch(slug){
   case 'dashboard':return admin?<WorkforceSummary/>:<><Journey/><Overview workspace={workspace}/></>
   case 'employees':return <Directory/>
   case 'profile':return <><section className="panel"><h2>Employment details</h2><p>{person.name}</p><p>Employee number: {person.number}</p><p>Corporate email: {person.email}</p></section><Onboarding admin={false} workspace={workspace}/></>
   case 'onboarding':return <Onboarding admin={admin} workspace={workspace}/>
   case 'documents':return <Documents admin={admin} personId={person.id}/>
   case 'customers':case 'projects':case 'reporting-managers':case 'allocation':case 'allocations':return <Operations admin={admin} view={slug}/>
   case 'leaves':case 'holidays':return <Leave admin={admin} view={slug} review={canReview}/>
   case 'timesheets':return <WeeklyTime admin={admin} review={rm}/>
   case 'team-approvals':return <><Team/><Leave admin={false} view="approvals"/>{rm&&<WeeklyTime admin={false} approvalsOnly/>}</>
   case 'announcements':case 'policies':return <Bulletins admin={admin} kind={slug==='policies'?'policy':'announcement'}/>
   case 'reports':return <Administration/>
   case 'settings':return <Settings access={access} admin={admin}/>
  }
 }
 return <AppShell workspace={workspace} person={person.name} approvals={canReview}><h1>{slug==='dashboard'&&admin?'Workforce overview':slug==='dashboard'?'Welcome, '+person.name:slug==='documents'&&!admin?'My Documents':slug==='leaves'&&admin?'Leave Management':item.label}</h1><Suspense key={slug} fallback={<p role="status">Opening module…</p>}><div>{module()}</div></Suspense></AppShell>
}
