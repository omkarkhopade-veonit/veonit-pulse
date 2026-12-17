import { LayoutDashboard, Users, UserPlus, Building2, FolderKanban, Layers, Network, CalendarDays, Clock, Palmtree, Megaphone, ChartColumn, Settings, UserRound, Files, ListChecks } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export type Workspace = 'admin' | 'employee'
type Item = { slug: string; label: string; icon: LucideIcon; group: string; permission?: 'team.approvals' | 'reports.read' }
const item = (slug: string, label: string, icon: LucideIcon, group: string): Item => ({ slug, label, icon, group })
const dashboard = item('dashboard', 'Dashboard', LayoutDashboard, 'Workspace')
const settings = item('settings', 'Settings', Settings, 'Preferences')
export const navigation: Record<Workspace, Item[]> = {
  admin: [dashboard, item('employees','Employees',Users,'People'), item('onboarding','Onboarding',UserPlus,'People'),
    item('documents','Private documents',Files,'People'),item('reporting-managers','Reporting managers',Network,'People'),item('customers','Customers',Building2,'Operations'),
    item('projects','Projects',FolderKanban,'Operations'),item('allocations','Allocations',Layers,'Operations'),
    item('leaves','Leave requests',Palmtree,'Operations'),item('timesheets','Timesheets',Clock,'Operations'),
    item('holidays','Holidays',CalendarDays,'Company'),item('announcements','Announcements',Megaphone,'Company'),
    {...item('reports','Reports',ChartColumn,'Company'),permission:'reports.read'},item('policies','Company policies',Files,'Company'),settings],
  employee: [dashboard,item('profile','My profile',UserRound,'My workspace'),item('documents','Documents',Files,'My workspace'),
    item('allocation','My allocation',Layers,'My workspace'),item('leaves','My leave',Palmtree,'My workspace'),
    item('timesheets','My timesheet',Clock,'My workspace'),item('holidays','Holidays',CalendarDays,'Company'),
    item('announcements','Announcements',Megaphone,'Company'),{...item('team-approvals','Team approvals',ListChecks,'Team'),permission:'team.approvals'},item('policies','Company policies',Files,'Company'),settings],
}

export function moduleHref(workspace:Workspace|undefined,target:string){
 if(!workspace)return '#'+target
 const slugs:Record<string,string>={onboarding:workspace==='admin'?'onboarding':'profile',documents:'documents','leave-requests':'leaves','weekly-time':'timesheets','company-publications':'announcements',allocations:workspace==='admin'?'allocations':'allocation',directory:'employees',reports:'reports'}
 return '/'+workspace+'/'+(slugs[target]??'dashboard')
}
