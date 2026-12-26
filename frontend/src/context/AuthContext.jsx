import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { api } from '../lib/api'
import { readCachedUser, writeCachedUser, clearAllUserCaches } from '../lib/cache'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUserState] = useState(() => readCachedUser())
  const [loading, setLoading] = useState(() => readCachedUser() === null)

  const setUser = useCallback((nextOrUpdater) => {
    setUserState((prev) => {
      const next = typeof nextOrUpdater === 'function' ? nextOrUpdater(prev) : nextOrUpdater
      writeCachedUser(next || null)
      return next
    })
  }, [])

  useEffect(() => {
    let ignore = false
    api
      .get('/auth.php?action=me')
      .then((res) => {
        if (!ignore) {
          const next = res.data.user || null
          if (!next) clearAllUserCaches()
          setUser(next)
        }
      })
      .catch(() => {
        if (!ignore) {
          clearAllUserCaches()
          setUser(null)
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })
    const onUnauthorized = () => {
      clearAllUserCaches()
      setUser(null)
    }
    window.addEventListener('selffin:unauthorized', onUnauthorized)
    return () => {
      ignore = true
      window.removeEventListener('selffin:unauthorized', onUnauthorized)
    }
  }, [setUser])

  const login = async (email, password) => {
    clearAllUserCaches()
    const res = await api.post('/auth.php?action=login', { action: 'login', email, password })
    if (res.data.success) setUser(res.data.user)
    return res.data
  }

  const register = async (name, email, password) => {
    clearAllUserCaches()
    const res = await api.post('/auth.php?action=register', { action: 'register', name, email, password })
    if (res.data.success) setUser(res.data.user)
    return res.data
  }

  const googleLogin = async ({ credential, access_token } = {}) => {
    clearAllUserCaches()
    const res = await api.post('/auth.php?action=google_login', {
      action: 'google_login',
      credential,
      access_token,
    })
    if (res.data.success) setUser(res.data.user)
    return res.data
  }

  const logout = async () => {
    try {
      await api.delete('/auth.php')
    } finally {
      clearAllUserCaches()
      setUserState(null)
    }
  }

  const refresh = useCallback(async () => {
    const res = await api.get('/auth.php?action=me')
    const next = res.data.user || null
    if (!next) clearAllUserCaches()
    setUser(next)
    return next
  }, [setUser])

  return (
    <AuthContext.Provider value={{ user, loading, login, register, googleLogin, logout, setUser, refresh }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
