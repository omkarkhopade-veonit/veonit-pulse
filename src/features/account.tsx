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
type Department={id:number;name:string}
export function Account(){
 const [personId,setPersonId]=useState(0)
 const [person,setPerson]=useState(''),[admin,setAdmin]=useState(false),[rows,setRows]=useState<Department[]>([]),[message,setMessage]=useState('Loading account…'),[name,setName]=useState('')
 useEffect(()=>{const controller=new AbortController()
 async function load(){
 const me=await fetch('/api/v1/workforce/me',{signal:controller.signal});if(!me.ok)throw Error('Employee sign-in required')
 const info=await me.json();setPersonId(info.data.id);setPerson(info.data.name);setAdmin(info.workspace==='admin')
 if(info.workspace==='admin'){const response=await fetch('/api/v1/workforce/departments',{signal:controller.signal});if(!response.ok)throw Error('Could not load departments');setRows((await response.json()).data)}
 setMessage('')
 }void load().catch((e:Error)=>{if(!controller.signal.aborted)setMessage(e.message)});return ()=>controller.abort()},[])
 return <div className="live-account"><h1>{person?'Welcome, '+person:'Employee account'}</h1><p role="status">{message}</p>{person&&<><nav aria-label="Account sections" className="account-sections">
 {admin&&<><a href="#directory">Employee directory</a><a href="#departments">Departments</a><a href="#reports">Reports and audit</a></>}
 <a href="#allocations">Allocations</a><a href="#onboarding">Profile and onboarding</a><a href="#documents">Documents</a>
 <a href="#leave-requests">Leave and holidays</a><a href="#weekly-time">Weekly time</a><a href="#company-publications">VeonIT Company Policies</a>
 <button onClick={async()=>{try{const r=await fetch('/api/v1/workforce/logout',{method:'POST'});if(!r.ok)throw Error();const body=await r.json();window.location.assign(body.redirect==='/cdn-cgi/access/logout'?body.redirect:'/login')}catch{setMessage('Sign-out failed. Try again.')}}}>Sign out</button></nav><Overview/></>}{admin&&<section id="departments" className="panel"><h2>Departments</h2><ul>{rows.map(row=><li key={row.id}>{row.name}</li>)}</ul><form onSubmit={async e=>{e.preventDefault();try{const response=await fetch('/api/v1/workforce/departments',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name})});const body=await response.json();if(!response.ok)throw Error(body.error);setRows(prev=>[...prev,body.data]);setName('');setMessage('Department saved');window.dispatchEvent(new Event('pulse-data-change'))}catch{setMessage('Department could not be saved')}}}><label>Department name<input required maxLength={100} value={name} onChange={e=>setName(e.target.value)}/></label><button className="retry">Add department</button></form></section>}{admin&&<><Directory/><Administration/></>}{person&&<><Operations admin={admin}/><Bulletins admin={admin}/><Onboarding admin={admin}/><WeeklyTime admin={admin}/><Leave admin={admin}/><Documents admin={admin} personId={personId}/></>}</div>
}
