import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './contexts/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import AdminDashboard from './pages/admin/Dashboard'
import StudentProfile from './pages/admin/StudentProfile'
import AdminExams from './pages/admin/Exams'
import ExamDetail from './pages/admin/ExamDetail'
import AdminRankings from './pages/admin/Rankings'
import StudentDashboard from './pages/student/Dashboard'
import StudentRankings from './pages/student/Rankings'
import Share from './pages/Share'

function RootRedirect() {
  const { role } = useAuth()
  if (role === 'admin') return <Navigate to="/admin/dashboard" replace />
  if (role === 'student') return <Navigate to="/student/dashboard" replace />
  return <Navigate to="/login" replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<Login />} />
      <Route path="/share/:token" element={<Share />} />

      <Route path="/admin/dashboard" element={
        <ProtectedRoute requiredRole="admin"><AdminDashboard /></ProtectedRoute>
      } />
      <Route path="/admin/students/:id" element={
        <ProtectedRoute requiredRole="admin"><StudentProfile /></ProtectedRoute>
      } />
      <Route path="/admin/exams" element={
        <ProtectedRoute requiredRole="admin"><AdminExams /></ProtectedRoute>
      } />
      <Route path="/admin/exams/:id" element={
        <ProtectedRoute requiredRole="admin"><ExamDetail /></ProtectedRoute>
      } />
      <Route path="/admin/rankings" element={
        <ProtectedRoute requiredRole="admin"><AdminRankings /></ProtectedRoute>
      } />

      <Route path="/student/dashboard" element={
        <ProtectedRoute requiredRole="student"><StudentDashboard /></ProtectedRoute>
      } />
      <Route path="/student/rankings" element={
        <ProtectedRoute requiredRole="student"><StudentRankings /></ProtectedRoute>
      } />

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}
