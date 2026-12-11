import { ShieldCheck } from 'lucide-react'
import { Panel, PageHeader } from '@/components/common/panels'
export function Login(){
 return <><PageHeader title="Employee sign-in" description="VeonIT Pulse · Internal employee portal"/><Panel title="Corporate access"><ShieldCheck className="text-primary" aria-hidden="true"/><p>Access is for registered VeonIT employees. Use the invitation from your administrator to open the official portal.</p><p className="mt-4" role="status">Corporate email sign-in is not configured yet.</p></Panel></>
}
