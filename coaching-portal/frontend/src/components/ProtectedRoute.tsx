import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import type { Role } from '../types'

interface Props {
  children: React.ReactNode
  requiredRole: Role | Role[]
}

export default function ProtectedRoute({ children, requiredRole }: Props) {
  const { token, role } = useAuth()
  const allowed = Array.isArray(requiredRole) ? requiredRole : [requiredRole]
  if (!token || !role || !allowed.includes(role)) {
    return <Navigate to="/login" replace />
  }
  return <>{children}</>
}
