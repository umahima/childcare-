import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../api/http.js'
import { AuthContext } from './AuthContext.js'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [sessionError, setSessionError] = useState('')

  const refreshUser = useCallback(async () => {
    setLoading(true)
    setSessionError('')
    try {
      const { data } = await api.get('/auth/me')
      setUser(data.user)
      return data.user
    } catch (error) {
      if (error.response?.status === 401) {
        setUser(null)
        return null
      }
      setSessionError(error.response?.data?.error || 'Could not check your sign-in session.')
      throw error
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    api.get('/auth/me')
      .then(({ data }) => { if (active) setUser(data.user) })
      .catch((error) => {
        if (!active) return
        if (error.response?.status !== 401) setSessionError(error.response?.data?.error || 'Could not check your sign-in session.')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const login = useCallback(async (credentials) => {
    const { data } = await api.post('/auth/login', credentials)
    setUser(data.user)
    setSessionError('')
    return data.user
  }, [])

  const register = useCallback(async (details) => {
    const { data } = await api.post('/auth/register', details)
    setUser(data.user)
    setSessionError('')
    return data.user
  }, [])

  const logout = useCallback(async () => {
    await api.post('/auth/logout')
    setUser(null)
  }, [])

  const requestPasswordReset = useCallback(async (email) => (await api.post('/auth/password-reset/request', { email })).data, [])
  const resetPassword = useCallback(async (token, password) => {
    const { data } = await api.post('/auth/password-reset/confirm', { token, password })
    setUser(data.user)
    return data.user
  }, [])

  const updateUser = useCallback((updates) => {
    setUser((current) => current ? { ...current, ...updates } : current)
  }, [])

  const value = useMemo(() => ({
    user,
    loading,
    sessionError,
    login,
    register,
    logout,
    requestPasswordReset,
    resetPassword,
    refreshUser,
    updateUser,
  }), [user, loading, sessionError, login, register, logout, requestPasswordReset, resetPassword, refreshUser, updateUser])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
