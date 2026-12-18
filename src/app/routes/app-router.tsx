const Account=lazy(()=>import('@/features/account').then(m=>({default:m.Account})))
import { lazy,Suspense,useState } from 'react'
import { Login } from '@/features/dev/login'
import { fixtures, type Scenario } from '@/features/employee/tasks'
import { BrowserRouter, Link, Route, Routes } from 'react-router'
import { ArrowUpRight, Building2, UserRound, Activity } from 'lucide-react'
import { Brand } from '@/components/layout/app-shell'
import { ThemeToggle } from '@/components/layout/theme-toggle'
import { PageHeader } from '@/components/common/panels'
import { AdminDashboard } from '@/features/admin/pages/admin-dashboard'
import { EmployeeDashboard } from '@/features/employee/pages/employee-dashboard'
import { DevStatus } from '@/features/dev/status'
const FunctionalWorkspace=lazy(()=>import('@/features/functional-workspace').then(m=>({default:m.FunctionalWorkspace})))
function Preview() {
 return <><PageHeader title="Local synthetic previews" description="Explore the internal employee portal with illustrative data."/><div className="entry-grid">
 {([{label:'Admin workspace',path:'admin',icon:Building2,description:'Workforce, allocation and approval monitoring.'},{label:'Employee workspace',path:'employee',icon:UserRound,description:'Your project, time, leave and updates.'}]).map(item=>
 <Link className="entry-card" key={item.path} to={'/dev/preview/'+item.path}><item.icon/><h2>{item.label}</h2><p>{item.description}</p><ArrowUpRight/></Link>)}</div>
 <Link className="status-link" to="/dev/status"><Activity size={17}/>Development status</Link></>
}
function Standalone({children}:{children:React.ReactNode}) {
 return <div className="standalone"><header><Brand/><ThemeToggle/></header><main>{children}</main></div>
}
export function AppRouter() {
 const [scenario,setScenario]=useState<Scenario>('internal')
 const preview=import.meta.env.DEV && import.meta.env.VITE_PULSE_PREVIEW==='1' && ['127.0.0.1','localhost','[::1]'].includes(location.hostname)
 const login=<Standalone><Login/></Standalone>
 return <BrowserRouter><Suspense fallback={<main role="status">Opening Pulse…</main>}><Routes><Route path="/account" element={<Standalone><Account/></Standalone>}/><Route path="/" element={login}/><Route path="/login" element={login}/>
 <Route path="/dev/preview" element={preview?<Standalone><Preview/><label>Employee fixture <select value={scenario} onChange={e=>setScenario(e.target.value as Scenario)}>{Object.keys(fixtures).map(key=><option key={key}>{key}</option>)}</select></label></Standalone>:login}/>
 {(['admin','employee'] as const).map(workspace=><Route key={workspace} path={workspace+'/:slug?'} element={<FunctionalWorkspace workspace={workspace}/>}/>)}
 <Route path="/dev/preview/admin" element={preview?<Standalone><AdminDashboard/></Standalone>:login}/>
 <Route path="/dev/preview/employee" element={preview?<Standalone><EmployeeDashboard employee={fixtures[scenario]}/></Standalone>:login}/>
 <Route path="/dev/status" element={preview?<Standalone><DevStatus/></Standalone>:login}/>
 <Route path="*" element={<Standalone><PageHeader title="Page not found" description="This address does not match a Pulse page."/><Link className="status-link" to="/">Return to sign-in</Link></Standalone>}/></Routes></Suspense></BrowserRouter>
}
