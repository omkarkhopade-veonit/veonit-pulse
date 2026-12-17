import {useEffect,useRef,useState,type FormEvent} from 'react'
import {Reference,Specialty} from './reference'

export function CreateEmployee({close,created}:{close:()=>void;created:(number:string)=>void}){
 const dialog=useRef<HTMLDialogElement>(null)
 function markInvalid(form:HTMLFormElement,name:string){
  for(const control of form.querySelectorAll('input,select')){
   if(control.getAttribute('name')===name){
    control.setAttribute('aria-invalid','true')
    control.setAttribute('aria-describedby','creation-error')
   }else{
    control.removeAttribute('aria-invalid')
    control.removeAttribute('aria-describedby')
   }
  }
 }
 const [busy,setBusy]=useState(false),[error,setError]=useState('')
 useEffect(()=>{dialog.current?.showModal()},[])
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault()
  if(busy)return
  const form=event.currentTarget
  const values=new FormData(form)
  const field=(name:string)=>String(values.get(name)??'').trim()
  const messages:Record<string,string>={first:'First name is required.',last:'Last name is required.',email:'Enter a valid corporate email.',number:'Employee number is required.',departmentId:'Please select a department.',locationId:'Please select a location.',managerId:'Please select a valid Reporting Manager.',joined:'Invalid joining date.',phone:'Enter a valid phone number.'}
  for(const [key,message] of Object.entries(messages)){
   const control=form.elements.namedItem(key)
   if((control instanceof HTMLInputElement||control instanceof HTMLSelectElement)&&(!control.validity.valid||(control.required&&!field(key)))){
    markInvalid(form,key);control.focus();setError(message);return
   }
  }
  const payload={name:field('first')+' '+field('last'),email:field('email'),number:field('number'),phone:field('phone')||undefined,
   joined:field('joined')||undefined,designation:field('designation'),specialty:field('specialty')||null,
   departmentId:Number(field('departmentId')),locationId:Number(field('locationId')),managerId:Number(field('managerId')),management:field('classification')==='management'}
  setBusy(true)
  try{
   const response=await fetch('/api/v1/workforce/employees',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
   const body=await response.json()
   if(!response.ok){
    setError(body.error)
    const invalid=form.elements.namedItem(/email/i.test(body.error)?'email':'number')
    if(invalid instanceof HTMLInputElement){markInvalid(form,invalid.name);invalid.focus()}
    return
   }
   dialog.current?.close()
   created(payload.number)
  }catch{setError('Unable to confirm creation. Search by employee number before retrying.')}
  finally{setBusy(false)}
 }
 return <dialog className="record-editor hire" ref={dialog} aria-labelledby="hire-title" onCancel={e=>{if(busy)e.preventDefault();else close()}}>
 <h2 id="hire-title">Add Employee</h2>
 <form noValidate onSubmit={submit}>
 <h3>Personal information</h3>
 <label>First name<input required name="first" maxLength={49}/></label><label>Last name<input required name="last" maxLength={50}/></label>
 <label>Corporate email<input name="email" required type="email" maxLength={255}/></label>
 <label>Contact phone<input name="phone" type="tel" maxLength={30} pattern={String.raw`[+0-9\(\) \-]{5,30}`}/></label>
 <h3>Employment · Active on creation</h3>
 <label>Employee number<input name="number" maxLength={32} required/></label><label>Joining date<input type="date" name="joined"/></label>
 <Reference kind="department" name="departmentId" label="Department" required/>
 <Reference kind="location" name="locationId" label="Location" required/>
 <label>Designation<input name="designation" maxLength={100}/></label><Specialty/>
 <h3>Reporting and allocation</h3>
 <Reference kind="manager" name="managerId" label="Internal Reporting Manager" required/>
 <label>Workforce classification<select name="classification"><option value="standard">Standard · allocate later</option><option value="management">Management &amp; Board · non-billable</option></select></label>
 <footer>{error&&<p id="creation-error" role="alert">{error}</p>}<button type="button" disabled={busy} onClick={close}>Cancel</button><button className="retry" disabled={busy}>{busy?'Saving…':'Create employee'}</button></footer>
 </form></dialog>
}
