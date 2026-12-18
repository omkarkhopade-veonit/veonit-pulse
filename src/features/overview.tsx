import {Shortcuts} from './shortcuts'
import {Clock,CalendarDays,ListTodo,Palmtree} from 'lucide-react'
import {moduleHref} from '@/config/navigation'
import type {Workspace} from '@/config/navigation'
import {RecordQueue} from './record-queue'
import {useEffect,useState} from 'react'
import {Facts,Panel} from '@/components/common/panels'
type Data={personal:{completed:{event:string;createdAt:string}[];allocation:{project:string;customer:string;manager:string;start:string}|null;manager:{name:string}|null;holidays:{day:string;name:string}[];announcements:{title:string;starts:string}[];balances:{available:number|null;target:number;minutes:number};tasks:{target:string;title:string;detail:string}[];pendingLeave:{count:number};unread:{count:number};latestWeek:{week:string;minutes:number;state:string}|null};admin?:{workforce:{category:string;count:number}[];departments:{name:string;count:number}[];queues:{joiners:number;overdue:number;openChecklist:number;pendingLeave:number;pendingTime:number;invitations:number}}}
export function Overview({workspace}:{workspace?:Workspace}){
 const [historyRevision,refreshHistory]=useState(0)
 const [data,setData]=useState<Data>(),[error,setError]=useState(false)
 useEffect(()=>{let current=true;let seq=0;const ctrl=new AbortController();const load=async()=>{const order=++seq;try{const r=await fetch('/api/v1/workforce/overview',{signal:ctrl.signal});if(!r.ok)throw Error();const d=await r.json();if(current&&order===seq){setData(d);refreshHistory(v=>v+1);setError(false)}}catch{if(current&&order===seq)setError(true)}};void load();window.addEventListener('pulse-data-change',load);return ()=>{current=false;ctrl.abort();window.removeEventListener('pulse-data-change',load)}},[])
 if(error)return <p role="alert">Overview unavailable.</p>
 if(!data)return <p role="status">Loading overview…</p>
 const {personal,admin}=data
 const taskRow=(row:Data['personal']['tasks'][number],i:number)=><p key={i}><a href={moduleHref(workspace,row.target)}>{row.title}</a> {row.detail}</p>
 return <div className="my-4 grid gap-4"> {admin&&<div className="two-col"><Panel title="Active workforce"><Facts rows={[[ 'Total employees',admin.workforce.reduce((n,r)=>n+r.count,0)],...admin.workforce.map(r=>[r.category,r.count] as const)]}/></Panel><Panel title="Department distribution"><Facts rows={admin.departments.map(r=>[r.name,r.count])}/></Panel><Panel title="Operational monitoring"><Facts rows={[[ 'New joiners (last 30 days)',admin.queues.joiners],['Missing mandatory timesheets (previous week)',admin.queues.overdue],['Open checklist items',admin.queues.openChecklist],['Pending leave',admin.queues.pendingLeave],['Submitted timesheets',admin.queues.pendingTime],['Queued invitations',admin.queues.invitations]]}/></Panel></div>}<div className="watch personal">
 <a className="panel" href="/employee/leaves"><Palmtree/><strong>{personal.balances.available===null?'Pending':personal.balances.available+' days'}</strong>Paid Leave Balance</a>
 <a className="panel" href="/employee/leaves"><CalendarDays/><strong>{personal.pendingLeave.count}</strong>Leave Requests Awaiting Approval</a>
 <a className="panel" href="/employee/timesheets"><Clock/><strong>{Number((personal.balances.minutes/60).toFixed(2))}</strong>Hours Logged This Week<progress className="meter" aria-label="Weekly hours logged against target" max={personal.balances.target} value={Math.min(personal.balances.target,personal.balances.minutes)}/><small>Target {Number((personal.balances.target/60).toFixed(2))} hours</small></a>
 <a className="panel" href="#tasks"><ListTodo/><strong>{personal.tasks.length}</strong>Pending Tasks</a>
 </div><div className="summary-grid" id="tasks">
 <Panel title={'Pending tasks ('+personal.tasks.length+')'}>{personal.tasks.length?<>{personal.tasks.slice(0,5).map(taskRow)}{personal.tasks.length>5&&<details><summary>Show {personal.tasks.length-5} more tasks</summary>{personal.tasks.slice(5).map(taskRow)}</details>}</>:<p>No outstanding actions.</p>}</Panel>
 <Panel title="Current allocation"><Facts rows={[[ 'Project',personal.allocation?.project??'Unassigned'],['Customer',personal.allocation?.customer??'Unassigned'],
 ['Assignment manager',personal.allocation?.manager??'Unassigned'],['Organizational reporting manager',personal.manager?.name??'Unassigned']]}/></Panel>
 <Panel title="Upcoming holidays">{personal.holidays.length?<Facts rows={personal.holidays.map(h=>[h.day,h.name])}/>:<p>No upcoming holidays for your assignments</p>}</Panel>
 <Panel title="Recent announcements">{personal.announcements.length?personal.announcements.map((n,i)=><p key={i}>{n.starts} / <a href={moduleHref(workspace,'company-publications')}>{n.title}</a></p>):<p>No current announcements</p>}</Panel>
 </div>
 <Shortcuts/>
 <details><summary>Workflow history</summary><RecordQueue<{id:number;module:string;record_id:number;action:string;queue_date:string}>
 endpoint="/api/v1/workforce/overview/history" title="Workflow events" initialSort="newest" revision={historyRevision}
 render={entry=><p>{entry.queue_date} UTC / {entry.action} / <a href={moduleHref(workspace,entry.module)}>Open module</a></p>}/>
 {personal.completed.length>0&&<details><summary>Recent audit activity</summary>{personal.completed.map((r,i)=><p key={i}>{r.createdAt} UTC / {r.event.replaceAll('.',' ')}</p>)}</details>}</details>
 <Panel title="My activity"><Facts rows={[[ 'Leave requests awaiting review',personal.pendingLeave.count],['Unread publications',personal.unread.count],['Latest recorded week',personal.latestWeek?personal.latestWeek.week+' · '+personal.latestWeek.minutes+' minutes · '+personal.latestWeek.state:'No entries']]}/></Panel>
</div>
}
