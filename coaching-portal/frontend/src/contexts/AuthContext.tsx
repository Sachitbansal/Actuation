import { createContext, useContext, useState, type ReactNode } from 'react'
import type { Role } from '../types'

interface AuthState {
  token: string | null
  role: Role | null
}

interface AuthContextValue extends AuthState {
  login: (token: string, role: Role) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<AuthState>(() => ({
    token: localStorage.getItem('token'),
    role: (localStorage.getItem('role') as Role | null),
  }))

  const login = (token: string, role: Role) => {
    localStorage.setItem('token', token)
    localStorage.setItem('role', role)
    setAuth({ token, role })
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('role')
    setAuth({ token: null, role: null })
  }

  return (
    <AuthContext.Provider value={{ ...auth, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be inside AuthProvider')
  return ctx
}
