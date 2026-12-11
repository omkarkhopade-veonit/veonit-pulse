import { Link } from 'react-router'
import { pendingTasks, type fixtures } from '../tasks'
import { Clock, Palmtree, ListChecks, Files } from 'lucide-react'
import { Panel, QuickLinks, Facts, PageHeader } from '@/components/common/panels'
import { StatCard } from '@/components/common/stat-card'
import { news, scenarios } from '@/mocks/dashboard-data'
export function EmployeeDashboard({employee}:{employee:(typeof fixtures)['internal']}) {
 const management=employee.allocation==='management'
 const data=scenarios[employee.allocation==='billable'?'billable':'internal']
 const tasks=pendingTasks(employee)
 return <><div className="heading-row"><PageHeader title={'Welcome, '+employee.name.split(' ')[0]} description={employee.name+' ? '+(management?'Management':'Software Engineer ? Engineering')}/></div>
 <div className="metrics"><StatCard icon={Palmtree} label="Available PTO" value="8 days" note="Illustrative balance"/><StatCard icon={ListChecks} label="Pending leave" value={1} note="Awaiting manager review"/><StatCard icon={Clock} label="Weekly hours" value={management?'Pending':(data.billable+data.internal)+' / 40'} note="Illustrative weekly target"/><StatCard icon={Files} label="Pending Tasks" value={tasks.length} note="Actions for you"/></div>
 <section className="mb-5"><Panel title="Pending Tasks">{tasks.length===0?<p>You?re all caught up. No pending tasks require your attention.</p>:tasks.map(task=><div className="border-b py-3 last:border-0" key={task.title}><small>{task.category}</small><h3><Link className="text-primary underline" to={'/employee/'+task.module}>{task.title}</Link></h3><p>{task.description}</p></div>)}</Panel></section>
 <div className="two-col"><Panel title="Current allocation"><div className="project-name">{management?'Board operations':data.project}</div><Facts rows={[[ 'Customer',data.customer],['Reporting manager','Ari Lane'],['Department',management?'Management':'Engineering']]}/></Panel>
 <Panel title="Weekly timesheet"><div className="project-name">32 <small>hours recorded</small></div>{!management && <div className="track hours"><i style={{width:'80%'}}/></div>}<Facts rows={[[ 'Submission',data.policy+' · Draft'],['Billable hours',data.billable],['Non-billable hours',data.internal]]}/></Panel>
 <Panel title="Calendar & announcements"><Facts rows={[[ 'Applicable calendar',data.calendar],['Upcoming holiday',data.holiday],['Company announcement',news]]}/></Panel>
 <QuickLinks workspace="employee" links={[[ 'leaves','Apply leave'],['timesheets','Open timesheet'],['profile','View profile'],['documents','Manage documents'],['holidays','View holiday calendar'],['policies','VeonIT Company Policies']]}/></div></>
}
