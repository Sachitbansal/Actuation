import { createContext, useContext, useState, useEffect, type ReactNode } from 'react'
import type { Role } from '../types'

interface AuthState {
  token: string | null
  role: Role | null
  studentId: number | null
}

interface AuthContextValue extends AuthState {
  login: (token: string, role: Role, studentId: number | null) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<AuthState>(() => ({
    token: localStorage.getItem('token'),
    role: (localStorage.getItem('role') as Role | null),
    studentId: localStorage.getItem('studentId') ? Number(localStorage.getItem('studentId')) : null,
  }))

  const login = (token: string, role: Role, studentId: number | null) => {
    localStorage.setItem('token', token)
    localStorage.setItem('role', role)
    if (studentId != null) localStorage.setItem('studentId', String(studentId))
    setAuth({ token, role, studentId })
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('role')
    localStorage.removeItem('studentId')
    setAuth({ token: null, role: null, studentId: null })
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
