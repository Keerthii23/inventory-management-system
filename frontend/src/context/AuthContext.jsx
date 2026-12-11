import { createContext, useContext, useEffect, useState } from 'react'
import { getCurrentUser } from '../services/authService'

const AuthContext = createContext(null)

function readStoredUser() {
  try {
    const raw = localStorage.getItem('ims_user')
    return raw ? JSON.parse(raw) : null
  } catch {
    localStorage.removeItem('ims_user')
    return null
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('ims_token') || '')
  const [user, setUser] = useState(readStoredUser)
  const [isLoading, setIsLoading] = useState(
    () => Boolean(localStorage.getItem('ims_token'))
  )

  useEffect(() => {
    function handleUnauthorized() {
      localStorage.removeItem('ims_token')
      localStorage.removeItem('ims_user')
      setToken('')
      setUser(null)
      setIsLoading(false)
    }

    window.addEventListener('ims:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('ims:unauthorized', handleUnauthorized)
  }, [])

  useEffect(() => {
    if (!token) return undefined

    let active = true

    getCurrentUser(token)
      .then((response) => {
        if (!active) return
        const currentUser = response.data
        localStorage.setItem('ims_user', JSON.stringify(currentUser))
        setUser(currentUser)
      })
      .catch((error) => {
        if (!active) return
        if (error.status === 401 || error.status === 403) {
          localStorage.removeItem('ims_token')
          localStorage.removeItem('ims_user')
          setToken('')
          setUser(null)
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [token])

  function saveAuth(nextToken, nextUser) {
    localStorage.setItem('ims_token', nextToken)
    localStorage.setItem('ims_user', JSON.stringify(nextUser))
    setToken(nextToken)
    setUser(nextUser)
    setIsLoading(true)
  }

  function logout() {
    localStorage.removeItem('ims_token')
    localStorage.removeItem('ims_user')
    setToken('')
    setUser(null)
    setIsLoading(false)
  }

  return (
    <AuthContext.Provider value={{ token, user, isLoading, saveAuth, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext)
}
