import { Account } from '@/features/account'
import { useState } from 'react'
import { Login } from '@/features/dev/login'
import { fixtures, type Scenario } from '@/features/employee/tasks'
import { BrowserRouter, Link, Route, Routes } from 'react-router'
import { ArrowUpRight, Building2, UserRound, Activity } from 'lucide-react'
import { AppShell, Brand } from '@/components/layout/app-shell'
import { ThemeToggle } from '@/components/layout/theme-toggle'
import { PageHeader, EmptyState } from '@/components/common/panels'
import { AdminDashboard } from '@/features/admin/pages/admin-dashboard'
import { EmployeeDashboard } from '@/features/employee/pages/employee-dashboard'
import { DevStatus } from '@/features/dev/status'
import { navigation, type Workspace } from '@/config/navigation'
function Preview() {
 return <><PageHeader title="Local synthetic previews" description="Explore the internal employee portal with illustrative data."/><div className="entry-grid">
 {([{label:'Admin workspace',path:'admin',icon:Building2,description:'Workforce, allocation and approval monitoring.'},{label:'Employee workspace',path:'employee',icon:UserRound,description:'Your project, time, leave and updates.'}]).map(item=>
 <Link className="entry-card" key={item.path} to={'/'+item.path+'/dashboard'}><item.icon/><h2>{item.label}</h2><p>{item.description}</p><ArrowUpRight/></Link>)}</div>
 <Link className="status-link" to="/dev/status"><Activity size={17}/>Development status</Link></>
}
function Standalone({children}:{children:React.ReactNode}) {
 return <div className="standalone"><header><Brand/><ThemeToggle/></header><main>{children}</main></div>
}
export function AppRouter() {
 const [scenario,setScenario]=useState<Scenario>('internal')
 const preview=import.meta.env.DEV && import.meta.env.VITE_PULSE_PREVIEW==='1' && ['127.0.0.1','localhost','[::1]'].includes(location.hostname)
 const login=<Standalone><Login/></Standalone>
 return <BrowserRouter><Routes><Route path="/account" element={<Standalone><Account/></Standalone>}/><Route path="/" element={login}/><Route path="/login" element={login}/>
 <Route path="/dev/preview" element={preview?<Standalone><Preview/><label>Employee fixture <select value={scenario} onChange={e=>setScenario(e.target.value as Scenario)}>{Object.keys(fixtures).map(key=><option key={key}>{key}</option>)}</select></label></Standalone>:login}/>
 {(['admin','employee'] as Workspace[]).map(workspace=><Route key={workspace} path={workspace} element={preview?<AppShell workspace={workspace}/>:login}>
 {navigation[workspace].map(item=><Route key={item.slug} path={item.slug} element={item.slug==='dashboard'?(workspace==='admin'?<AdminDashboard/>:<EmployeeDashboard employee={fixtures[scenario]}/>):<>
 <PageHeader title={item.label} description={workspace==='admin'?'Admin workspace':'Employee workspace'}/><EmptyState title="Planned module">{item.slug==='policies'?'Browse published VeonIT policies and access applicable documents when the library becomes available.':item.permission==='team.approvals'?'Reserved for authorized internal Reporting Managers.':'This module is scheduled for a later milestone.'}</EmptyState></>}/>)}</Route>)}
 <Route path="/dev/status" element={preview?<Standalone><DevStatus/></Standalone>:login}/>
 <Route path="*" element={<Standalone><PageHeader title="Page not found" description="This address does not match a Pulse page."/><Link className="status-link" to="/">Return to sign-in</Link></Standalone>}/></Routes></BrowserRouter>
}
