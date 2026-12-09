import { createContext, useContext, useState } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('ims_token') || '')
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('ims_user')
    return raw ? JSON.parse(raw) : null
  })

  function saveAuth(nextToken, nextUser) {
    localStorage.setItem('ims_token', nextToken)
    localStorage.setItem('ims_user', JSON.stringify(nextUser))
    setToken(nextToken)
    setUser(nextUser)
  }

  function logout() {
    localStorage.removeItem('ims_token')
    localStorage.removeItem('ims_user')
    setToken('')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ token, user, saveAuth, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext)
}
