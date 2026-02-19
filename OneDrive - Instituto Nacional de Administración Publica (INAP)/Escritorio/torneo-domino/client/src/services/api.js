// client/src/services/api.js
import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' }
})

// Interceptor para manejar errores globalmente
api.interceptors.response.use(
  r => r.data,
  err => {
    const msg = err.response?.data?.error || err.message || 'Error de red'
    return Promise.reject(new Error(msg))
  }
)

// ── Torneos ──────────────────────────────────────────────
export const torneoApi = {
  getActivo: () => api.get('/torneos/activo'),
  getAll: () => api.get('/torneos'),
  getById: id => api.get(`/torneos/${id}`),
  create: data => api.post('/torneos', data),
  update: (id, data) => api.put(`/torneos/${id}`, data),
}

// ── Jugadores ─────────────────────────────────────────────
export const jugadoresApi = {
  getAll: torneoId => api.get('/jugadores', { params: { torneoId } }),
  create: data => api.post('/jugadores', data),
  update: (id, data) => api.put(`/jugadores/${id}`, data),
  delete: id => api.delete(`/jugadores/${id}`),
  asignarMesas: torneoId => api.post('/jugadores/asignar-mesas', { torneo_id: torneoId }),
  importar: (torneoId, jugadores) => api.post('/jugadores/importar', { torneo_id: torneoId, jugadores }),
}

// ── Partidas ──────────────────────────────────────────────
export const partidasApi = {
  getAll: (torneoId, ronda) => api.get('/partidas', { params: { torneoId, ronda } }),
  create: data => api.post('/partidas', data),
  update: (id, data) => api.put(`/partidas/${id}`, data),
  delete: id => api.delete(`/partidas/${id}`),
}

// ── Estadísticas ──────────────────────────────────────────
export const estadisticasApi = {
  getTabla: (torneoId, ronda) => api.get('/estadisticas', { params: { torneoId, ronda } }),
  getResumen: torneoId => api.get('/estadisticas/resumen', { params: { torneoId } }),
}

// ── Rondas ────────────────────────────────────────────────
export const rondasApi = {
  getAll: torneoId => api.get('/rondas', { params: { torneoId } }),
  swiss: torneoId => api.post('/rondas/swiss', { torneoId }),
  completar: torneoId => api.post('/rondas/completar', { torneoId }),
  reset: (torneoId, ronda) => api.post('/rondas/reset', { torneoId, ronda }),
}

export const exportApi = {
  exportar: torneoId => api.get(`/export/${torneoId}`)
}

export default api
