import { createContext } from 'react'
export type Theme = 'light' | 'dark' | 'system'
export const ThemeContext = createContext<{theme: Theme; select: (value: Theme) => void}>({theme:'system', select:()=>{}})
