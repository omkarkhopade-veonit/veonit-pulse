import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { Activity, Bell, ChevronRight, Menu, PanelLeft, PanelsTopLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { ThemeToggle } from './theme-toggle'
import { navigation, type Workspace } from '@/config/navigation'

export function Brand() {
  return <Link className="brand" aria-label="VeonIT Pulse workspace selection" to="/"><span className="brand-icon"><Activity size={22}/></span><span>VeonIT <b>Pulse</b></span></Link>
}
function Sidebar({workspace,close}:{workspace:Workspace;close?:()=>void}) {
  const items = navigation[workspace].filter(item=>item.permission !== 'team.approvals')
  return <div className="side-inner"><Brand/><div className="workspace-id">{workspace} workspace</div><nav aria-label="Workspace navigation">
    {items.map((item,i)=><div key={item.slug}>{items[i-1]?.group!==item.group && <div className="group-title">{item.group}</div>}
      <NavLink title={item.label} aria-label={item.label} to={'/'+workspace+'/'+item.slug} onClick={close}><item.icon size={17}/><span>{item.label}</span></NavLink></div>)}</nav>
    <Link className="switch-link" title="Switch workspace" to="/"><PanelsTopLeft size={17}/><span>Switch workspace</span></Link></div>
}
export function AppShell({workspace}:{workspace:Workspace}) {
 const [collapsed,setCollapsed]=useState(false)
 const [open,setOpen]=useState(false)
 const {pathname}=useLocation()
 const page=navigation[workspace].find(item=>pathname.endsWith('/'+item.slug))?.label
 return <div className={'shell '+(collapsed?'collapsed':'')}><a className="skip" href="#content">Skip to content</a>
 <aside className="desktop-side"><Sidebar workspace={workspace}/></aside><div className="body-area"><header className="topbar">
 <Button variant="ghost" size="icon" className="desktop-toggle" aria-label="Toggle sidebar" aria-expanded={!collapsed} onClick={()=>setCollapsed(!collapsed)}><PanelLeft/></Button>
 <Sheet open={open} onOpenChange={setOpen}><SheetTrigger asChild><Button variant="ghost" size="icon" className="mobile-toggle" aria-label="Open navigation"><Menu/></Button></SheetTrigger>
 <SheetContent side="left" aria-describedby={undefined} className="drawer"><SheetTitle className="sr-only">Workspace navigation</SheetTitle><Sidebar workspace={workspace} close={()=>setOpen(false)}/></SheetContent></Sheet>
 <div className="crumb"><span>{workspace}</span><ChevronRight size={13}/>{page}</div><div className="controls"><ThemeToggle/>
 <button disabled aria-label="Notifications (planned)" title="Notifications (planned)"><Bell size={17}/></button>
 <details className="profile"><summary aria-label={workspace === 'admin' ? 'AP preview profile menu' : 'MV preview profile menu'}>{workspace==='admin'?'AP':'MV'}</summary><div><strong>{workspace==='admin'?'Admin preview':'Mira Vale'}</strong><Link to="/">Switch workspace</Link></div></details></div></header>
 <main id="content" tabIndex={-1} className="content"><div className="preview-label"><span/>Synthetic data preview</div><Outlet/></main></div></div>
}
