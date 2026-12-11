import { CalendarDays, Users, UserPlus, BriefcaseBusiness, Building2, UserRound, Palmtree, Clock, Timer } from 'lucide-react'
import { Panel, QuickLinks, Facts, PageHeader } from '@/components/common/panels'
import { allocation, departments, headcount, joiners, news, snapshot } from '@/mocks/dashboard-data'
import { StatCard } from '@/components/common/stat-card'

export function AdminDashboard() {
  return <>
    <div className="heading-row"><PageHeader title="Workforce overview" description="Headcount, allocation and activity across VeonIT."/><span className="date"><CalendarDays size={15}/>{snapshot}</span></div>
    <div className="metrics">
      <StatCard icon={Users} label="Total employees" value={headcount} note="Across 4 departments"/>
      <StatCard icon={UserPlus} label="New joiners" value={8} note="In the last 30 days"/>
      <StatCard icon={BriefcaseBusiness} label="Billable employees" value={156} note="65% of workforce"/>
      <StatCard icon={Building2} label="Internal employees" value={72} note="30% of workforce"/>
      <StatCard icon={UserRound} label="Unassigned employees" value={12} note="5% of workforce"/>
      <StatCard icon={Palmtree} label="Pending leave requests" value={6} note="Awaiting a decision"/>
      <StatCard icon={Clock} label="Pending timesheet approvals" value={9} note="With reporting managers"/>
      <StatCard icon={Timer} label="Overdue mandatory timesheets" value={3} note="Required periods only"/>
    </div>
    <div className="two-col">
      <Panel title="Workforce allocation"><div className="allocation-number">{headcount} <small>employees</small></div>
        <div className="allocation-bar" aria-hidden="true">{allocation.map(g=><span key={g.label} className={'tone-'+g.tone} style={{flex:g.value}}/>)}</div>
        <div className="legend">{allocation.map(g=><div key={g.label}><span className={'dot tone-'+g.tone}/><span>{g.label}</span><strong>{g.value}</strong><small>{g.value/headcount*100}%</small></div>)}</div>
      </Panel>
      <Panel title="Department distribution"><div className="bars">{departments.map(([label,value])=><div key={label}><div><span>{label}</span><strong>{value}</strong></div><div className="track"><i style={{width:value/headcount*100+'%'}}/></div></div>)}</div></Panel>
      <Panel title="Approval monitoring"><p>Decisions are routed to authorized internal approvers.</p><Facts rows={[[ 'Pending leave requests',6],['Pending timesheets',9],['Overdue mandatory timesheets',3],['Approved this week',21]]}/></Panel>
      <Panel title="Recent onboarding"><div className="entries">{joiners.map(([name,department,date])=><div key={name}><span className="initial">{name.split(' ').map(s=>s[0]).join('')}</span><span><strong>{name}</strong><small>{department}</small></span><time>{date}</time></div>)}</div></Panel>
      <Panel title="Coming up"><Facts rows={[[ 'Birthday · Mira Vale','16 Dec'],['VeonIT winter holiday','25 Dec'],['Announcement',news]]}/></Panel>
      <QuickLinks workspace="admin" links={[[ 'employees','Add employee'],['allocations','Manage allocations'],['holidays','Manage holidays'],['announcements','Publish announcement']]}/>
    </div>
  </>
}
