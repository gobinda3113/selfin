import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { api } from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let ignore = false
    api
      .get('/auth.php?action=me')
      .then((res) => { if (!ignore) setUser(res.data.user) })
      .catch(() => { if (!ignore) setUser(null) })
      .finally(() => { if (!ignore) setLoading(false) })
    const onUnauthorized = () => setUser(null)
    window.addEventListener('selffin:unauthorized', onUnauthorized)
    return () => {
      ignore = true
      window.removeEventListener('selffin:unauthorized', onUnauthorized)
    }
  }, [])

  const login = async (email, password) => {
    const res = await api.post('/auth.php?action=login', { action: 'login', email, password })
    if (res.data.success) setUser(res.data.user)
    return res.data
  }

  const register = async (name, email, password) => {
    const res = await api.post('/auth.php?action=register', { action: 'register', name, email, password })
    if (res.data.success) setUser(res.data.user)
    return res.data
  }

  const googleLogin = async ({ email, name, avatar, credential, access_token } = {}) => {
    const res = await api.post('/auth.php?action=google_login', {
      action: 'google_login',
      email,
      name,
      avatar,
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
      setUser(null)
    }
  }

  const refresh = useCallback(async () => {
    const res = await api.get('/auth.php?action=me')
    setUser(res.data.user)
    return res.data.user
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, login, register, googleLogin, logout, setUser, refresh }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
