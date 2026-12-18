import {Link} from 'react-router'
import {Users,CalendarDays,Clock,FolderOpen,Megaphone,Network,BookOpen,ClipboardCheck} from 'lucide-react'
export function Shortcuts({admin=false}:{admin?:boolean}){
 const links=admin?[
  ['employees','Employees',Users],['allocations','Allocate resource',Network],['onboarding','Onboarding',ClipboardCheck],['leaves','Leave management',CalendarDays],['announcements','Announcements',Megaphone]
 ] as const:[
  ['timesheets','Log time',Clock],['leaves','Request leave',CalendarDays],['documents','Upload documents',FolderOpen],['policies','Company policies',BookOpen],['allocation','My allocation',Network]
 ] as const
 return <div className="pulse-links">{links.map(([slug,title,Icon])=><Link key={slug} to={'/'+(admin?'admin':'employee')+'/'+slug}><Icon size={16}/>{title}</Link>)}</div>
}
