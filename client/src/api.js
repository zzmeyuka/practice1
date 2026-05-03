/**
 * Thin fetch wrapper centralizes JWT and error normalization for UI toasts / spinners.
 * Improvement: add refresh-token flow and AbortController pooling for navigation races.
 */

const TOKEN_KEY = 'codecraft_jwt'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
}

function apiBase() {
  const raw = import.meta.env.VITE_API_BASE
  return raw === undefined || raw === '' ? '' : raw.replace(/\/$/, '')
}

export async function api(path, options = {}) {
  const url = `${apiBase()}${path.startsWith('/') ? path : `/${path}`}`
  const headers = new Headers(options.headers || {})
  if (!headers.has('Content-Type') && options.body && typeof options.body === 'object') {
    headers.set('Content-Type', 'application/json')
    options.body = JSON.stringify(options.body)
  }

  const token = getToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const res = await fetch(url, { ...options, headers })
  const text = await res.text()
  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = { error: text || 'Unexpected response' }
  }

  if (!res.ok) {
    const err = new Error(data?.error || res.statusText || 'Request failed')
    err.details = data?.details
    err.status = res.status
    throw err
  }
  return data
}
