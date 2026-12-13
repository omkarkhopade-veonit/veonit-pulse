import {useEffect,useState} from 'react'
import {Facts,Panel} from '@/components/common/panels'
type Data={personal:{balances:{available:number|null;minutes:number};tasks:{target:string;title:string;detail:string}[];pendingLeave:{count:number};unread:{count:number};latestWeek:{week:string;minutes:number;state:string}|null};admin?:{workforce:{category:string;count:number}[];departments:{name:string;count:number}[];queues:{pendingLeave:number;pendingTime:number;invitations:number}}}
export function Overview(){
 const [data,setData]=useState<Data>(),[error,setError]=useState(false)
 useEffect(()=>{let current=true;let seq=0;const ctrl=new AbortController();const load=async()=>{const order=++seq;try{const r=await fetch('/api/v1/workforce/overview',{signal:ctrl.signal});if(!r.ok)throw Error();const d=await r.json();if(current&&order===seq){setData(d);setError(false)}}catch{if(current&&order===seq)setError(true)}};void load();window.addEventListener('pulse-data-change',load);return ()=>{current=false;ctrl.abort();window.removeEventListener('pulse-data-change',load)}},[])
 if(error)return <p role="alert">Overview unavailable.</p>
 if(!data)return <p role="status">Loading overview…</p>
 const {personal,admin}=data
 return <div className="my-4 grid gap-4"><div className="account-metrics"><Panel title="Available PTO"><strong>{personal.balances.available===null?'Entitlement pending':personal.balances.available+' days'}</strong></Panel>
 <Panel title="Pending leave"><strong>{personal.pendingLeave.count}</strong></Panel>
 <Panel title="Recorded this week"><strong>{Number((personal.balances.minutes/60).toFixed(2))} hours</strong></Panel></div>
 <Panel title={'Pending tasks ('+personal.tasks.length+')'}>{personal.tasks.length?personal.tasks.map((row,i)=><p key={i}><a href={'#'+row.target}>{row.title}</a> {row.detail}</p>):<p>No outstanding actions.</p>}</Panel>
 <Panel title="My activity"><Facts rows={[[ 'Leave requests awaiting review',personal.pendingLeave.count],['Unread publications',personal.unread.count],['Latest recorded week',personal.latestWeek?personal.latestWeek.week+' · '+personal.latestWeek.minutes+' minutes · '+personal.latestWeek.state:'No entries']]}/></Panel>
 {admin&&<div className="two-col"><Panel title="Active workforce"><Facts rows={[[ 'Total employees',admin.workforce.reduce((n,r)=>n+r.count,0)],...admin.workforce.map(r=>[r.category,r.count] as const)]}/></Panel><Panel title="Department distribution"><Facts rows={admin.departments.map(r=>[r.name,r.count])}/></Panel><Panel title="Operational monitoring"><Facts rows={[[ 'Pending leave',admin.queues.pendingLeave],['Submitted timesheets',admin.queues.pendingTime],['Queued invitations',admin.queues.invitations]]}/></Panel></div>}</div>
}
