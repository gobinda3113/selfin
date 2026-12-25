import { createContext, useContext, useEffect } from 'react'

const PreferencesContext = createContext({
  theme: 'light',
})

export function PreferencesProvider({ children }) {
  useEffect(() => {
    localStorage.removeItem('selffin_date_mode')
    localStorage.removeItem('selffin_theme')
    document.documentElement.classList.remove('dark')
  }, [])

  return (
    <PreferencesContext.Provider value={{ theme: 'light' }}>
      {children}
    </PreferencesContext.Provider>
  )
}

export function usePreferences() {
  return useContext(PreferencesContext)
}
