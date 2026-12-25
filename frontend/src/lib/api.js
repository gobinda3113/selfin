import axios from 'axios'

export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  timeout: 90000,
})

export function normalizeError(error) {
  if (error.response) {
    const data = error.response.data
    return {
      status: error.response.status,
      message:
        (typeof data === 'object' && data?.message) ||
        `Request failed with status ${error.response.status}`,
      raw: data,
    }
  }
  if (error.request) {
    return { status: 0, message: 'Could not reach the server. Check your connection and try again.', raw: null }
  }
  return { status: -1, message: error.message || 'Unexpected error', raw: null }
}

api.interceptors.response.use(
  (res) => {
    if (typeof res.data === 'string' && res.data.includes('aes.js')) {
      window.location.reload()
      return new Promise(() => {})
    }
    return res
  },
  (error) => {
    if (error.response?.status === 401 && !window.location.pathname.includes('login')) {
      window.dispatchEvent(new Event('selffin:unauthorized'))
    }
    return Promise.reject(normalizeError(error))
  }
)

export async function fetchAll(requests) {
  const results = await Promise.allSettled(requests)
  return results.map((r) => (r.status === 'fulfilled' ? r.value.data : null))
}
