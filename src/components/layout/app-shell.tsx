import {Inbox} from '@/features/inbox'
import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { ChevronRight, Menu, PanelLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { ThemeToggle } from './theme-toggle'
import { navigation, type Workspace } from '@/config/navigation'

export function Brand() {
  return <Link className="brand" aria-label="VeonIT Pulse home" to="/"><img src="/veonit-logo-header.webp" alt="VEONIT"/><span>Pulse</span></Link>
}
function Sidebar({workspace,approvals,close}:{workspace:Workspace;approvals:boolean;close?:()=>void}) {
  const items = navigation[workspace].filter(item=>item.permission !== 'team.approvals' || approvals)
  return <div className="side-inner"><Brand/><div className="workspace-id">{workspace} workspace</div><nav aria-label="Workspace navigation">
    {items.map((item,i)=><div key={item.slug}>{items[i-1]?.group!==item.group && <div className="group-title">{item.group}</div>}
      <NavLink title={item.label} aria-label={item.label} to={'/'+workspace+'/'+item.slug} onClick={close}><item.icon size={17}/><span>{item.label}</span></NavLink></div>)}</nav>
</div>
}
export function AppShell({workspace,person,approvals,children}:{workspace:Workspace;person:string;approvals:boolean;children:React.ReactNode}) {
 const [collapsed,setCollapsed]=useState(false)
 const [open,setOpen]=useState(false)
 const {pathname}=useLocation()
 const page=navigation[workspace].find(item=>pathname.endsWith('/'+item.slug))?.label
 return <div className={'shell '+(collapsed?'collapsed':'')}><a className="skip" href="#content">Skip to content</a>
 <aside className="desktop-side"><Sidebar approvals={approvals} workspace={workspace}/></aside><div className="body-area"><header className="topbar">
 <Button variant="ghost" size="icon" className="desktop-toggle" aria-label="Toggle sidebar" aria-expanded={!collapsed} onClick={()=>setCollapsed(!collapsed)}><PanelLeft/></Button>
 <Sheet open={open} onOpenChange={setOpen}><SheetTrigger asChild><Button variant="ghost" size="icon" className="mobile-toggle" aria-label="Open navigation"><Menu/></Button></SheetTrigger>
 <SheetContent side="left" aria-describedby={undefined} className="drawer"><SheetTitle className="sr-only">Workspace navigation</SheetTitle><Sidebar approvals={approvals} workspace={workspace} close={()=>setOpen(false)}/></SheetContent></Sheet>
 <div className="crumb"><span>{workspace}</span><ChevronRight size={13}/>{page}</div><div className="controls"><Inbox workspace={workspace} approvals={approvals}/><ThemeToggle/>
 <Link className="profile-link" aria-label={person+" settings"} title={person} to={'/'+workspace+'/settings'}><span className="user-badge" aria-hidden="true" data-initials={person.split(" ").slice(0,2).map(s=>s[0]).join("").toUpperCase()}/><span>{person}</span></Link></div></header>
 <main id="content" tabIndex={-1} className="content live-account">{children}</main></div></div>
}
