import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import api, { getErrorMessage } from './api'

const AuthContext = createContext(null)

export const useAuth = () => useContext(AuthContext)

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('token')))
  const [error, setError] = useState('')

  const logout = useCallback(() => {
    localStorage.removeItem('token')
    setUser(null)
  }, [])

  const startSession = ({ token, user }) => {
    localStorage.setItem('token', token)
    setUser(user)
  }

  const refreshUser = useCallback(async () => {
    setError('')
    try {
      const { data } = await api.get('/auth/me')
      setUser(data.user)
    } catch (err) {
      if (err.response?.status !== 401) setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const id = api.interceptors.response.use(undefined, (err) => {
      if (err.response?.status === 401 && localStorage.getItem('token')) {
        toast.error(getErrorMessage(err))
        logout()
      }
      return Promise.reject(err)
    })
    if (localStorage.getItem('token')) refreshUser()
    return () => api.interceptors.response.eject(id)
  }, [logout, refreshUser])

  return (
    <AuthContext.Provider value={{ user, setUser, loading, error, startSession, refreshUser, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
