import {Departments} from './departments'
import {Administration} from './administration'
import {Onboarding} from './onboarding'
import {Documents} from './documents'
import {Overview} from './overview'
import {Leave} from './leave'
import {WeeklyTime} from './time'
import {Bulletins} from './bulletins'
import {Operations} from './operations'
import {Directory} from './directory'
import {useEffect,useState} from 'react'
export function Account(){
 const [access,setAccess]=useState<{roles:{role:string}[];leaveDepartments:{name:string}[];documentReviewer:boolean;history:{event:string;createdAt:string;metadata:string}[]}>()
 const [personId,setPersonId]=useState(0)
 const [person,setPerson]=useState(''),[admin,setAdmin]=useState(false),[message,setMessage]=useState('Loading account…')
 useEffect(()=>{const controller=new AbortController()
 async function load(){
 const me=await fetch('/api/v1/workforce/me',{signal:controller.signal});if(!me.ok)throw Error('Employee sign-in required')
 const info=await me.json();setPersonId(info.data.id);setPerson(info.data.name);setAdmin(info.workspace==='admin')
 const inventory=await fetch('/api/v1/workforce/permissions',{signal:controller.signal})
 if(inventory.ok)setAccess(await inventory.json())

 setMessage('')
 }void load().catch((e:Error)=>{if(!controller.signal.aborted)setMessage(e.message)});return ()=>controller.abort()},[])
 return <div className="live-account"><h1>{person?'Welcome, '+person:'Employee account'}</h1><p role="status">{message}</p>{person&&<><nav aria-label="Account sections" className="account-sections">
 {admin&&<><a href="#directory">Employee directory</a><a href="#departments">Departments</a><a href="#reports">Reports and audit</a></>}
 <a href="#allocations">Allocations</a><a href="#onboarding">Profile and onboarding</a><a href="#documents">Documents</a>
 <a href="#leave-requests">Leave and holidays</a><a href="#weekly-time">Weekly time</a><a href="#company-publications">VeonIT Company Policies</a>
 <button onClick={async()=>{try{const r=await fetch('/api/v1/workforce/logout',{method:'POST'});if(!r.ok)throw Error();const body=await r.json();window.location.assign(body.redirect==='/cdn-cgi/access/logout'?body.redirect:'/login')}catch{setMessage('Sign-out failed. Try again.')}}}>Sign out</button></nav>{access&&<details><summary>My permissions</summary>
 <p>Assigned roles: {access.roles.map(r=>r.role).join(', ')}</p><p>Leadership leave scope: {access.leaveDepartments.map(r=>r.name).join(', ')||'None'}</p>
 <p>Confidential document review: {access.documentReviewer?'Granted':'Not granted'}</p>
 {access.roles.some(r=>r.role==='rm')&&<p>Reporting manager decisions are restricted to assigned employee records.</p>}
 <details><summary>Recorded grant changes</summary>{access.history.length?access.history.map((r,i)=><p key={i}>{r.createdAt} UTC / {r.event} / {r.metadata}</p>):<p>No changes recorded since grant history began.</p>}</details></details>}<Overview/></>}{admin&&<Departments/>}{admin&&<><Directory/><Administration/></>}{person&&<><Operations admin={admin}/><Bulletins admin={admin}/><Onboarding admin={admin}/><WeeklyTime admin={admin}/><Leave admin={admin}/><Documents admin={admin} personId={personId}/></>}</div>
}
