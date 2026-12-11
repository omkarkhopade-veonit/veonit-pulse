import type { ReactNode } from 'react'
import { Card } from '@/components/ui/card'
import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
export function Panel({title, children, action}:{title:string; children:ReactNode; action?:ReactNode}) {
  return <Card className="panel"><div className="panel-heading"><h2>{title}</h2>{action}</div>{children}</Card>
}
export function QuickLinks({ workspace, links }:{workspace:string;links:string[][]}) {
  return <Panel title="Quick links"><div className="quick-links">{links.map(([slug,label])=><Link key={slug} to={'/'+workspace+'/'+slug}>{label}<ArrowUpRight size={15}/></Link>)}</div></Panel>
}
export function Facts({rows}:{rows:(readonly [string,string|number])[]}) {
  return <dl className="facts">{rows.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
}
export function PageHeader({title,description}:{title:string;description:string}) {
  return <div className="page-heading"><h1>{title}</h1><p>{description}</p></div>
}
export function EmptyState({title,children}:{title:string;children:ReactNode}) {
  return <Panel title={title}><p>{children}</p></Panel>
}
export function Feedback({error,children}:{error?:boolean;children:ReactNode}) {
  return <p role={error?'alert':'status'} className={error?'error-text':'muted'}>{children}</p>
}
