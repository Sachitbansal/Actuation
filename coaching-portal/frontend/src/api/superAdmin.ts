import client from './client'
import type { Teacher } from '../types'

export const getTeachers = () =>
  client.get<Teacher[]>('/super-admin/teachers').then((r) => r.data)

export const createTeacher = (data: { name: string; subject: string }) =>
  client.post<Teacher>('/super-admin/teachers', data).then((r) => r.data)

export const deleteTeacher = (id: number) =>
  client.delete(`/super-admin/teachers/${id}`)
