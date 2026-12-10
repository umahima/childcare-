import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AdminAuthContext } from './AdminAuthContext.js'
import { adminRequest } from '../adminApi.js'

export default function AdminAuthProvider({ children }) {
  const [admin, setAdmin] = useState(null)
  const [checking, setChecking] = useState(true)
  const [authError, setAuthError] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    let active = true
    adminRequest('/auth/me')
      .then(({ admin: sessionAdmin }) => {
        if (active) setAdmin(sessionAdmin)
      })
      .catch((error) => {
        if (!active) return
        if (error.status !== 401) setAuthError(error.message)
      })
      .finally(() => {
        if (active) setChecking(false)
      })
    return () => { active = false }
  }, [])

  useEffect(() => {
    const handleUnauthorized = () => {
      setAdmin(null)
      setChecking(false)
      navigate('/admin/login', { replace: true })
    }
    window.addEventListener('admin:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('admin:unauthorized', handleUnauthorized)
  }, [navigate])

  const login = useCallback(async (email, password) => {
    setAuthError('')
    const result = await adminRequest('/auth/login', { method: 'POST', body: { email, password } })
    setAdmin(result.admin)
    return result.admin
  }, [])

  const logout = useCallback(async () => {
    await adminRequest('/auth/logout', { method: 'POST' })
    setAdmin(null)
    navigate('/admin/login', { replace: true })
  }, [navigate])

  const value = useMemo(() => ({
    admin,
    checking,
    authError,
    clearAuthError: () => setAuthError(''),
    login,
    logout,
  }), [admin, checking, authError, login, logout])

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>
}
