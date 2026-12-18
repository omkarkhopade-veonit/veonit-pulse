import {label} from './format'
import {useEffect,useRef,type ReactNode} from 'react'
export function Status({value}:{value:string}){return <span className={'state '+value.replaceAll(' ','-')}>{label(value)}</span>}
export function Modal({title,close,children}:{title:string;close:()=>void;children:ReactNode}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{ref.current?.showModal()},[])
 return <dialog className="record-editor" aria-label={title} ref={ref} onCancel={e=>{e.preventDefault();close()}}><div className="spread"><h2>{title}</h2><button aria-label="Dismiss" onClick={close}>×</button></div>{children}</dialog>
}
