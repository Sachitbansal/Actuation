import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import type { Role } from '../types'

interface Props {
  children: React.ReactNode
  requiredRole: Role
}

export default function ProtectedRoute({ children, requiredRole }: Props) {
  const { token, role } = useAuth()
  if (!token || role !== requiredRole) {
    return <Navigate to="/login" replace />
  }
  return <>{children}</>
}
