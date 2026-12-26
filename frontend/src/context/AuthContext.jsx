import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { api } from '../lib/api'

const AuthContext = createContext(null)
const USER_CACHE_KEY = 'selffin_user_cache'

function readCachedUser() {
  try {
    const raw = sessionStorage.getItem(USER_CACHE_KEY) || localStorage.getItem(USER_CACHE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function writeCachedUser(nextUser) {
  try {
    if (nextUser) {
      const json = JSON.stringify(nextUser)
      sessionStorage.setItem(USER_CACHE_KEY, json)
      localStorage.setItem(USER_CACHE_KEY, json)
    } else {
      sessionStorage.removeItem(USER_CACHE_KEY)
      localStorage.removeItem(USER_CACHE_KEY)
    }
  } catch {}
}

function clearSessionCaches() {
  writeCachedUser(null)
  try {
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const k = sessionStorage.key(i)
      if (k && k.startsWith('selffin_')) sessionStorage.removeItem(k)
    }
  } catch {}
}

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
          if (!next) clearSessionCaches()
          setUser(next)
        }
      })
      .catch(() => {
        if (!ignore) {
          clearSessionCaches()
          setUser(null)
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })
    const onUnauthorized = () => {
      clearSessionCaches()
      setUser(null)
    }
    window.addEventListener('selffin:unauthorized', onUnauthorized)
    return () => {
      ignore = true
      window.removeEventListener('selffin:unauthorized', onUnauthorized)
    }
  }, [setUser])

  const login = async (email, password) => {
    clearSessionCaches()
    const res = await api.post('/auth.php?action=login', { action: 'login', email, password })
    if (res.data.success) setUser(res.data.user)
    return res.data
  }

  const register = async (name, email, password) => {
    clearSessionCaches()
    const res = await api.post('/auth.php?action=register', { action: 'register', name, email, password })
    if (res.data.success) setUser(res.data.user)
    return res.data
  }

  const googleLogin = async ({ credential, access_token } = {}) => {
    clearSessionCaches()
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
      clearSessionCaches()
      setUserState(null)
    }
  }

  const refresh = useCallback(async () => {
    const res = await api.get('/auth.php?action=me')
    const next = res.data.user || null
    if (!next) clearSessionCaches()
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
