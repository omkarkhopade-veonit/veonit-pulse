import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react'
import { ThemeContext, type Theme } from './theme-context'
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, select] = useState<Theme>(() => {
    try { const value = localStorage.getItem('pulse-theme'); if (value === 'dark' || value === 'light') return value } catch { /* Storage may be unavailable. */ }
    return 'system'
  })
  useLayoutEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)')
    const update = () => document.documentElement.classList.toggle('dark', theme === 'dark' || (theme === 'system' && media.matches))
    update()
    if (theme === 'system') media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [theme])
  useEffect(() => { try { localStorage.setItem('pulse-theme',theme) } catch { /* In-memory selection still works. */ } }, [theme])
  return <ThemeContext.Provider value={{theme, select}}>{children}</ThemeContext.Provider>
}
