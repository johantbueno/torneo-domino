// client/src/stores/torneoStore.js
import { create } from 'zustand'
import { torneoApi, jugadoresApi, estadisticasApi } from '../services/api.js'

const useTorneoStore = create((set, get) => ({
  // State
  torneo: null,
  jugadores: [],
  estadisticas: [],
  isOnline: navigator.onLine,
  loading: false,
  error: null,

  // Setters
  setTorneo: torneo => set({ torneo }),
  setJugadores: jugadores => set({ jugadores }),
  setEstadisticas: estadisticas => set({ estadisticas }),
  setOnlineStatus: isOnline => set({ isOnline }),
  setError: error => set({ error }),

  // Fetch torneo activo
  fetchTorneo: async () => {
    try {
      set({ loading: true, error: null })
      const res = await torneoApi.getActivo()
      set({ torneo: res.data, loading: false })
      return res.data
    } catch (e) {
      set({ error: e.message, loading: false })
      return null
    }
  },

  // Fetch jugadores del torneo activo
  fetchJugadores: async () => {
    const { torneo } = get()
    if (!torneo) return
    try {
      const res = await jugadoresApi.getAll(torneo.id)
      set({ jugadores: res.data })
    } catch (e) {
      set({ error: e.message })
    }
  },

  // Fetch estadísticas
  fetchEstadisticas: async (ronda) => {
    const { torneo } = get()
    if (!torneo) return
    try {
      const res = await estadisticasApi.getTabla(torneo.id, ronda)
      set({ estadisticas: res.data })
    } catch (e) {
      set({ error: e.message })
    }
  },

  // Avanzar ronda
  avanzarRonda: async () => {
    const { torneo } = get()
    if (!torneo) return
    const nuevaRonda = Math.min(torneo.ronda_actual + 1, torneo.rondas_totales)
    try {
      const res = await torneoApi.update(torneo.id, { ronda_actual: nuevaRonda })
      set({ torneo: res.data })
    } catch (e) {
      set({ error: e.message })
    }
  }
}))

// Listener online/offline
window.addEventListener('online', () => useTorneoStore.getState().setOnlineStatus(true))
window.addEventListener('offline', () => useTorneoStore.getState().setOnlineStatus(false))

export default useTorneoStore
