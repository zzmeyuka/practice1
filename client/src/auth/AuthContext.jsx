import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, clearToken, getToken, setToken } from '../api.js'

/**
 * AuthContext keeps session user in memory — replace with Redux/Zustand if app grows significantly.
 */

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [bootstrapping, setBootstrapping] = useState(true)

  const refreshMe = useCallback(async () => {
    const t = getToken()
    if (!t) {
      setUser(null)
      setBootstrapping(false)
      return
    }
    try {
      const me = await api('/api/auth/me')
      setUser(me)
    } catch {
      clearToken()
      setUser(null)
    } finally {
      setBootstrapping(false)
    }
  }, [])

  useEffect(() => {
    refreshMe()
  }, [refreshMe])

  const loginWithTokenPayload = async (payload) => {
    setToken(payload.token)
    setBootstrapping(false)
    setUser(payload.user)
    try {
      const me = await api('/api/auth/me')
      setUser(me)
    } catch {
      clearToken()
      setUser(null)
    }
  }

  const logout = () => {
    clearToken()
    setUser(null)
  }

  const value = useMemo(
    () => ({
      user,
      bootstrapping,
      refreshMe,
      loginWithTokenPayload,
      logout,
      isManagerOrAdmin: user && (user.role === 'manager' || user.role === 'admin'),
    }),
    [user, bootstrapping, refreshMe],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be inside AuthProvider')
  return ctx
}
