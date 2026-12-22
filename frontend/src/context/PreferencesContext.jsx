import { createContext, useContext, useEffect, useState } from 'react'

const PreferencesContext = createContext({
  theme: 'light',
  toggleTheme: () => {},
  dateMode: 'AD',
  toggleDateMode: () => {},
})

export function PreferencesProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('selffin_theme') || 'light'
  })

  const [dateMode, setDateMode] = useState(() => {
    return localStorage.getItem('selffin_date_mode') || 'AD'
  })

  useEffect(() => {
    localStorage.setItem('selffin_theme', theme)
    if (theme === 'dark') {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [theme])

  useEffect(() => {
    localStorage.setItem('selffin_date_mode', dateMode)
  }, [dateMode])

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }

  const toggleDateMode = () => {
    setDateMode((prev) => (prev === 'BS' ? 'AD' : 'BS'))
  }

  return (
    <PreferencesContext.Provider value={{ theme, toggleTheme, dateMode, toggleDateMode }}>
      {children}
    </PreferencesContext.Provider>
  )
}

export function usePreferences() {
  return useContext(PreferencesContext)
}
