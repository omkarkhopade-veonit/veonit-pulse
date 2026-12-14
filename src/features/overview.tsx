import {RecordQueue} from './record-queue'
import {useEffect,useState} from 'react'
import {Facts,Panel} from '@/components/common/panels'
type Data={personal:{completed:{event:string;createdAt:string}[];allocation:{project:string;customer:string;manager:string;start:string}|null;manager:{name:string}|null;holidays:{day:string;name:string}[];announcements:{title:string;starts:string}[];balances:{available:number|null;minutes:number};tasks:{target:string;title:string;detail:string}[];pendingLeave:{count:number};unread:{count:number};latestWeek:{week:string;minutes:number;state:string}|null};admin?:{workforce:{category:string;count:number}[];departments:{name:string;count:number}[];queues:{joiners:number;overdue:number;openChecklist:number;pendingLeave:number;pendingTime:number;invitations:number}}}
export function Overview(){
 const [historyRevision,refreshHistory]=useState(0)
 const [data,setData]=useState<Data>(),[error,setError]=useState(false)
 useEffect(()=>{let current=true;let seq=0;const ctrl=new AbortController();const load=async()=>{const order=++seq;try{const r=await fetch('/api/v1/workforce/overview',{signal:ctrl.signal});if(!r.ok)throw Error();const d=await r.json();if(current&&order===seq){setData(d);refreshHistory(v=>v+1);setError(false)}}catch{if(current&&order===seq)setError(true)}};void load();window.addEventListener('pulse-data-change',load);return ()=>{current=false;ctrl.abort();window.removeEventListener('pulse-data-change',load)}},[])
 if(error)return <p role="alert">Overview unavailable.</p>
 if(!data)return <p role="status">Loading overview…</p>
 const {personal,admin}=data
 return <div className="my-4 grid gap-4"><div className="account-metrics"><Panel title="Available PTO"><strong>{personal.balances.available===null?'Entitlement pending':personal.balances.available+' days'}</strong></Panel>
 <Panel title="Pending leave"><strong>{personal.pendingLeave.count}</strong></Panel>
 <Panel title="Recorded this week"><strong>{Number((personal.balances.minutes/60).toFixed(2))} hours</strong></Panel></div>
 <Panel title={'Pending tasks ('+personal.tasks.length+')'}>{personal.tasks.length?personal.tasks.map((row,i)=><p key={i}><a href={'#'+row.target}>{row.title}</a> {row.detail}</p>):<p>No outstanding actions.</p>}</Panel>
 <Panel title="Current allocation"><Facts rows={[[ 'Project',personal.allocation?.project??'Unassigned'],['Customer',personal.allocation?.customer??'Unassigned'],
 ['Assignment manager',personal.allocation?.manager??'Unassigned'],['Organizational reporting manager',personal.manager?.name??'Unassigned']]}/></Panel>
 <Panel title="Upcoming holidays">{personal.holidays.length?<Facts rows={personal.holidays.map(h=>[h.day,h.name])}/>:<p>No upcoming holidays for your assignments</p>}</Panel>
 <Panel title="Recent announcements">{personal.announcements.length?personal.announcements.map((n,i)=><p key={i}>{n.starts} ? <a href="#company-publications">{n.title}</a></p>):<p>No current announcements</p>}</Panel>
 <details><summary>Workflow history</summary><RecordQueue<{id:number;module:string;record_id:number;action:string;queue_date:string}>
 endpoint="/api/v1/workforce/overview/history" title="Workflow events" initialSort="newest" revision={historyRevision}
 render={entry=><p>{entry.queue_date} UTC / {entry.action} / <a href={'#'+entry.module}>Open module</a></p>}/>
 {personal.completed.length>0&&<details><summary>Recent audit activity</summary>{personal.completed.map((r,i)=><p key={i}>{r.createdAt} UTC / {r.event.replaceAll('.',' ')}</p>)}</details>}</details>
 <Panel title="My activity"><Facts rows={[[ 'Leave requests awaiting review',personal.pendingLeave.count],['Unread publications',personal.unread.count],['Latest recorded week',personal.latestWeek?personal.latestWeek.week+' · '+personal.latestWeek.minutes+' minutes · '+personal.latestWeek.state:'No entries']]}/></Panel>
 {admin&&<div className="two-col"><Panel title="Active workforce"><Facts rows={[[ 'Total employees',admin.workforce.reduce((n,r)=>n+r.count,0)],...admin.workforce.map(r=>[r.category,r.count] as const)]}/></Panel><Panel title="Department distribution"><Facts rows={admin.departments.map(r=>[r.name,r.count])}/></Panel><Panel title="Operational monitoring"><Facts rows={[[ 'Pending leave',admin.queues.pendingLeave],['Submitted timesheets',admin.queues.pendingTime],['Queued invitations',admin.queues.invitations]]}/></Panel></div>}</div>
}
