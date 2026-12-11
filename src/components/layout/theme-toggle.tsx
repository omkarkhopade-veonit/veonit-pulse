import { useContext } from 'react'
import { SunMoon } from 'lucide-react'
import { ThemeContext, type Theme } from '@/app/providers/theme-context'
export function ThemeToggle() {
  const {theme, select} = useContext(ThemeContext)
  return <label className="theme-control" title="Color theme"><SunMoon size={17}/><select aria-label="Color theme" value={theme} onChange={e=>select(e.target.value as Theme)}>
    <option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></label>
}
