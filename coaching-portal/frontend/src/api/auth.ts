import client from './client'
import type { AuthResponse } from '../types'

export const adminLogin = (username: string, password: string) =>
  client.post<AuthResponse>('/auth/admin/login', { username, password }).then((r) => r.data)

export const studentLogin = (username: string, password: string) =>
  client.post<AuthResponse>('/auth/student/login', { username, password }).then((r) => r.data)
