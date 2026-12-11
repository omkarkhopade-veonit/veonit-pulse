import { useState } from 'react'
import { Clock, Palmtree, ListChecks, Files } from 'lucide-react'
import { Panel, QuickLinks, Facts, PageHeader } from '@/components/common/panels'
import { StatCard } from '@/components/common/stat-card'
import { news, scenarios } from '@/mocks/dashboard-data'
export function EmployeeDashboard() {
 const [scenario,setScenario]=useState<keyof typeof scenarios>('internal')
 const data=scenarios[scenario]
 return <><div className="heading-row"><PageHeader title="Welcome back, Mira" description="Mira Vale · Software Engineer · Engineering"/>
 <label className="scenario">Preview scenario<select value={scenario} onChange={e=>setScenario(e.target.value as keyof typeof scenarios)}><option value="internal">Internal employee</option><option value="billable">Billable employee</option></select></label></div>
 <div className="metrics"><StatCard icon={Palmtree} label="Available PTO" value="8 days" note="Illustrative balance"/><StatCard icon={ListChecks} label="Pending leave" value={1} note="Awaiting manager review"/><StatCard icon={Clock} label="Weekly hours" value={(data.billable+data.internal)+' / 40'} note="Illustrative weekly target"/><StatCard icon={Files} label="Documents verified" value="3 / 4" note="One awaiting review"/></div>
 <div className="two-col"><Panel title="Current allocation"><div className="project-name">{data.project}</div><Facts rows={[[ 'Customer',data.customer],['Reporting manager','Ari Lane'],['Department','Engineering'],['Onboarding','3 of 4 steps complete']]}/></Panel>
 <Panel title="Weekly timesheet"><div className="project-name">32 <small>hours recorded</small></div><div className="track hours"><i style={{width:'80%'}}/></div><Facts rows={[[ 'Submission',data.policy+' · Draft'],['Billable hours',data.billable],['Non-billable hours',data.internal]]}/></Panel>
 <Panel title="Calendar & announcements"><Facts rows={[[ 'Applicable calendar',data.calendar],['Upcoming holiday',data.holiday],['Company announcement',news]]}/></Panel>
 <QuickLinks workspace="employee" links={[[ 'leaves','Apply leave'],['timesheets','Open timesheet'],['profile','View profile'],['documents','Manage documents'],['holidays','View holiday calendar']]}/></div></>
}
