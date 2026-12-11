import type { LucideIcon } from 'lucide-react'
import { Card } from '@/components/ui/card'
export function StatCard({icon:Icon,label,value,note}:{icon:LucideIcon;label:string;value:string|number;note:string}) {
 return <Card className="stat"><div className="stat-label"><span>{label}</span><Icon size={17}/></div><strong>{value}</strong><small>{note}</small></Card>
}
