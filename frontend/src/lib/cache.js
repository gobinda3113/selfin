const USER_CACHE_KEY = 'selffin_user_cache'

export function readCachedUser() {
  try {
    const raw = localStorage.getItem(USER_CACHE_KEY) || sessionStorage.getItem(USER_CACHE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function writeCachedUser(user) {
  try {
    if (user) {
      const json = JSON.stringify(user)
      localStorage.setItem(USER_CACHE_KEY, json)
      sessionStorage.setItem(USER_CACHE_KEY, json)
    } else {
      localStorage.removeItem(USER_CACHE_KEY)
      sessionStorage.removeItem(USER_CACHE_KEY)
    }
  } catch {}
}

export function readUserCache(uid, key) {
  if (!uid) return null
  try {
    const raw = localStorage.getItem(`selffin_u${uid}_${key}`)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function writeUserCache(uid, key, value) {
  if (!uid) return
  try {
    localStorage.setItem(`selffin_u${uid}_${key}`, JSON.stringify(value))
  } catch {}
}

export function clearAllUserCaches() {
  writeCachedUser(null)
  for (const store of [localStorage, sessionStorage]) {
    try {
      for (let i = store.length - 1; i >= 0; i--) {
        const k = store.key(i)
        if (k && (k.startsWith('selffin_u') || k.startsWith('selffin_dash_cache') || k === USER_CACHE_KEY)) {
          store.removeItem(k)
        }
      }
    } catch {}
  }
}
