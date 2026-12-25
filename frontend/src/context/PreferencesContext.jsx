import { createContext, useContext, useEffect, useState } from 'react'

const PreferencesContext = createContext({
  theme: 'light',
  toggleTheme: () => {},
})

export function PreferencesProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('selffin_theme') || 'light'
  })

  useEffect(() => {
    localStorage.removeItem('selffin_date_mode')
  }, [])

  useEffect(() => {
    localStorage.setItem('selffin_theme', theme)
    if (theme === 'dark') {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [theme])

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }

  return (
    <PreferencesContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </PreferencesContext.Provider>
  )
}

export function usePreferences() {
  return useContext(PreferencesContext)
}
