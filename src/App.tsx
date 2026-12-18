import { AppRouter } from '@/app/routes/app-router'
import { ThemeProvider } from '@/app/providers/theme-provider'
import './App.css'
import './workspace.css'
export default function App() { return <ThemeProvider><AppRouter/></ThemeProvider> }
