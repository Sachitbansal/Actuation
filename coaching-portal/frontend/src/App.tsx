import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './contexts/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import AdminDashboard from './pages/admin/Dashboard'
import StudentProfile from './pages/admin/StudentProfile'
import AdminExams from './pages/admin/Exams'
import ExamDetail from './pages/admin/ExamDetail'
import AdminRankings from './pages/admin/Rankings'
import PublicStudentProfile from './pages/public/StudentProfile'
import Teachers from './pages/super-admin/Teachers'

function RootRedirect() {
  const { role } = useAuth()
  if (role === 'admin' || role === 'super_admin') return <Navigate to="/admin/dashboard" replace />
  return <Navigate to="/login" replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<Login />} />
      <Route path="/student/:id" element={<PublicStudentProfile />} />

      <Route path="/admin/dashboard" element={
        <ProtectedRoute requiredRole={['admin', 'super_admin']}><AdminDashboard /></ProtectedRoute>
      } />
      <Route path="/admin/students/:id" element={
        <ProtectedRoute requiredRole={['admin', 'super_admin']}><StudentProfile /></ProtectedRoute>
      } />
      <Route path="/admin/exams" element={
        <ProtectedRoute requiredRole={['admin', 'super_admin']}><AdminExams /></ProtectedRoute>
      } />
      <Route path="/admin/exams/:id" element={
        <ProtectedRoute requiredRole={['admin', 'super_admin']}><ExamDetail /></ProtectedRoute>
      } />
      <Route path="/admin/rankings" element={
        <ProtectedRoute requiredRole={['admin', 'super_admin']}><AdminRankings /></ProtectedRoute>
      } />

      <Route path="/super-admin/teachers" element={
        <ProtectedRoute requiredRole="super_admin"><Teachers /></ProtectedRoute>
      } />

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}
