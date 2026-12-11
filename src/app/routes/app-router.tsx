import { BrowserRouter, Link, Route, Routes } from 'react-router'
import { ArrowUpRight, Building2, UserRound, Activity } from 'lucide-react'
import { AppShell, Brand } from '@/components/layout/app-shell'
import { ThemeToggle } from '@/components/layout/theme-toggle'
import { PageHeader, EmptyState } from '@/components/common/panels'
import { AdminDashboard } from '@/features/admin/pages/admin-dashboard'
import { EmployeeDashboard } from '@/features/employee/pages/employee-dashboard'
import { DevStatus } from '@/features/dev/status'
import { navigation, type Workspace } from '@/config/navigation'
function Entry() {
 return <><PageHeader title="Choose your workspace" description="Explore the internal employee portal with illustrative data."/><div className="entry-grid">
 {([{label:'Admin workspace',path:'admin',icon:Building2,description:'Workforce, allocation and approval monitoring.'},{label:'Employee workspace',path:'employee',icon:UserRound,description:'Your project, time, leave and updates.'}]).map(item=>
 <Link className="entry-card" key={item.path} to={'/'+item.path+'/dashboard'}><item.icon/><h2>{item.label}</h2><p>{item.description}</p><ArrowUpRight/></Link>)}</div>
 <Link className="status-link" to="/dev/status"><Activity size={17}/>Development status</Link></>
}
function Standalone({children}:{children:React.ReactNode}) {
 return <div className="standalone"><header><Brand/><ThemeToggle/></header><main>{children}</main></div>
}
export function AppRouter() {
 return <BrowserRouter><Routes><Route path="/" element={<Standalone><Entry/></Standalone>}/>
 {(['admin','employee'] as Workspace[]).map(workspace=><Route key={workspace} path={workspace} element={<AppShell workspace={workspace}/>}>
 {navigation[workspace].map(item=><Route key={item.slug} path={item.slug} element={item.slug==='dashboard'?(workspace==='admin'?<AdminDashboard/>:<EmployeeDashboard/>):<>
 <PageHeader title={item.label} description={workspace==='admin'?'Admin workspace':'Employee workspace'}/><EmptyState title="Planned module">{item.permission==='team.approvals'?'Reserved for authorized internal Reporting Managers.':'This module is scheduled for a later milestone.'}</EmptyState></>}/>)}</Route>)}
 <Route path="/dev/status" element={<Standalone><DevStatus/></Standalone>}/>
 <Route path="*" element={<Standalone><PageHeader title="Page not found" description="This address does not match a Pulse page."/><Link className="status-link" to="/">Return to workspaces</Link></Standalone>}/></Routes></BrowserRouter>
}
