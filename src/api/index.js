import axios from 'axios'

const http = axios.create({ baseURL: '/api' })

// ─── Employees ────────────────────────────────────────────
export const api = {
  employees: {
    list:       (params = {}) => http.get('/employees', { params }).then(r => r.data),
    create:     (data)        => http.post('/employees', data).then(r => r.data),
    update:     (id, data)    => http.patch(`/employees/${id}`, data).then(r => r.data),
  },

  // ─── Roles ──────────────────────────────────────────────
  roles: {
    list:       ()            => http.get('/roles').then(r => r.data),
    create:     (data)        => http.post('/roles', data).then(r => r.data),
    update:     (id, data)    => http.patch(`/roles/${id}`, data).then(r => r.data),
    resolve:    (roleName)    => http.get(`/roles/resolve/${encodeURIComponent(roleName)}`).then(r => r.data),
  },

  // ─── Substitutions ───────────────────────────────────────
  substitutions: {
    list:       ()            => http.get('/substitutions').then(r => r.data),
    create:     (data)        => http.post('/substitutions', data).then(r => r.data),
    update:     (id, data)    => http.patch(`/substitutions/${id}`, data).then(r => r.data),
  },
}

/** Extract a human-readable error message from an Axios error */
export function extractError(err) {
  const data = err?.response?.data
  if (!data) return err?.message ?? 'Неизвестная ошибка'
  if (data.conflicts) return { title: data.message, conflicts: data.conflicts, name: data.employeeName }
  return data.message ?? JSON.stringify(data)
}
