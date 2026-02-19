import React, { useState, useEffect, useCallback } from 'react'
import useTorneoStore from '../stores/torneoStore.js'
import { partidasApi } from '../services/api.js'
import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

function RondaBadge({ numero, completada, activa }) {
  if (completada) return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">✓ Completada</span>
  if (activa) return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700 animate-pulse">En curso</span>
  return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500">Pendiente</span>
}

function PareoCard({ pareo, index }) {
  return (
    <div className="card p-3 border-l-4 border-blue-400">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">Mesa {pareo.mesa}</span>
      </div>
      <div className="flex items-center justify-between">
        <div className="flex-1 text-sm font-semibold text-gray-800">{pareo.jugador1}</div>
        <div className="text-xs font-bold text-gray-400 px-3">VS</div>
        <div className="flex-1 text-sm font-semibold text-gray-800 text-right">{pareo.jugador2}</div>
      </div>
      {pareo.es_rematch && (
        <p className="text-xs text-amber-600 mt-1">⚠️ Rematch (pocos jugadores disponibles)</p>
      )}
    </div>
  )
}

export default function Rondas() {
  const { torneo, fetchTorneo } = useTorneoStore()
  const [rondas, setRondas] = useState([])
  const [pareos, setPareos] = useState([])
  const [loading, setLoading] = useState(false)
  const [loadingPareos, setLoadingPareos] = useState(false)
  const [msg, setMsg] = useState(null) // { type: 'success'|'error', text }
  const [rondaSeleccionada, setRondaSeleccionada] = useState(null)
  const [confirmarCompletar, setConfirmarCompletar] = useState(false)
  const [confirmarReset, setConfirmarReset] = useState(false)

  const showMsg = (type, text) => {
    setMsg({ type, text })
    setTimeout(() => setMsg(null), 4000)
  }

  const loadRondas = useCallback(async () => {
    if (!torneo) return
    try {
      const r = await api.get('/rondas', { params: { torneoId: torneo.id } })
      setRondas(r.data.data || [])
    } catch {}
  }, [torneo])

  useEffect(() => {
    fetchTorneo()
  }, [])

  useEffect(() => {
    loadRondas()
  }, [loadRondas])

  const generarPareos = async () => {
    if (!torneo) return
    setLoadingPareos(true)
    setPareos([])
    try {
      const r = await api.post('/rondas/swiss', { torneoId: torneo.id })
      if (r.data.success) {
        setPareos(r.data.pareos || [])
        showMsg('success', `✅ ${r.data.pareos?.length || 0} pareos generados para la Ronda ${r.data.ronda}`)
        loadRondas()
        await fetchTorneo()
      } else {
        showMsg('error', r.data.error || 'Error al generar pareos')
      }
    } catch (e) {
      showMsg('error', e.response?.data?.error || 'Error al generar pareos')
    } finally {
      setLoadingPareos(false)
    }
  }

  const completarRonda = async () => {
    if (!torneo) return
    setLoading(true)
    try {
      const r = await api.post('/rondas/completar', { torneoId: torneo.id })
      if (r.data.success) {
        showMsg('success', `✅ Ronda ${r.data.ronda_completada} completada. Avanzando a ronda ${r.data.ronda_actual}`)
        setPareos([])
        loadRondas()
        await fetchTorneo()
      } else {
        showMsg('error', r.data.error || 'Error al completar ronda')
      }
    } catch (e) {
      showMsg('error', e.response?.data?.error || 'Error al completar ronda')
    } finally {
      setLoading(false)
      setConfirmarCompletar(false)
    }
  }

  const resetearRonda = async () => {
    if (!torneo) return
    setLoading(true)
    try {
      const r = await api.post('/rondas/reset', { torneoId: torneo.id, ronda: torneo.ronda_actual })
      if (r.data.success) {
        showMsg('success', `🔄 Ronda ${torneo.ronda_actual} reiniciada`)
        setPareos([])
        loadRondas()
        await fetchTorneo()
      } else {
        showMsg('error', r.data.error || 'Error al resetear ronda')
      }
    } catch (e) {
      showMsg('error', e.response?.data?.error || 'Error al resetear ronda')
    } finally {
      setLoading(false)
      setConfirmarReset(false)
    }
  }

  const cargarPareoDeRonda = async (ronda) => {
    if (!torneo) return
    if (rondaSeleccionada === ronda.numero) {
      setRondaSeleccionada(null)
      setPareos([])
      return
    }
    setRondaSeleccionada(ronda.numero)
    try {
      const r = await partidasApi.getAll(torneo.id, ronda.numero)
      const partidas = r.data || []
      // Map partidas to pareos format
      const mapped = partidas.map(p => ({
        mesa: p.mesa,
        jugador1: p.jugador1_nombre || `Jugador ${p.jugador1_id}`,
        jugador2: p.jugador2_nombre || `Jugador ${p.jugador2_id}`,
        puntos1: p.puntos1,
        puntos2: p.puntos2,
        completada: p.puntos1 !== null && p.puntos2 !== null,
      }))
      setPareos(mapped)
    } catch {}
  }

  if (!torneo) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-6 text-center">
        <div className="text-7xl mb-4">🎲</div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Sin torneo activo</h2>
        <p className="text-gray-500">Crea un torneo desde el Dashboard para gestionar rondas.</p>
      </div>
    )
  }

  const rondaActual = torneo.ronda_actual
  const rondasTotales = torneo.rondas_totales
  const torneoFinalizado = rondaActual > rondasTotales
  const rondaCompletada = rondas.find(r => r.numero === rondaActual)?.completada

  return (
    <div className="p-4 space-y-4 max-w-2xl mx-auto">
      {/* Header */}
      <div className="card p-4 bg-gradient-to-r from-indigo-700 to-blue-700 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-indigo-200 text-xs font-medium uppercase tracking-wide">Gestión de Rondas</p>
            <h2 className="text-xl font-bold mt-0.5">{torneo.nombre}</h2>
          </div>
          <div className="bg-white/20 rounded-xl px-4 py-2 text-center">
            <div className="text-3xl font-bold">{Math.min(rondaActual, rondasTotales)}</div>
            <div className="text-indigo-200 text-xs">de {rondasTotales}</div>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mt-3">
          <div className="flex justify-between text-xs text-indigo-200 mb-1">
            <span>Progreso del torneo</span>
            <span>{Math.min(rondaActual - 1, rondasTotales)}/{rondasTotales} rondas completadas</span>
          </div>
          <div className="h-2 bg-white/20 rounded-full overflow-hidden">
            <div
              className="h-full bg-white rounded-full transition-all duration-500"
              style={{ width: `${(Math.min(rondaActual - 1, rondasTotales) / rondasTotales) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Mensaje de feedback */}
      {msg && (
        <div className={`card p-3 text-sm font-medium ${msg.type === 'success' ? 'bg-green-50 text-green-800 border border-green-200' : 'bg-red-50 text-red-800 border border-red-200'}`}>
          {msg.text}
        </div>
      )}

      {/* Torneo finalizado */}
      {torneoFinalizado ? (
        <div className="card p-6 text-center border-2 border-yellow-300">
          <div className="text-5xl mb-3">🏆</div>
          <h3 className="text-xl font-bold text-gray-800 mb-1">¡Torneo Finalizado!</h3>
          <p className="text-gray-500 text-sm">Se completaron todas las {rondasTotales} rondas. Ve a la tabla de posiciones para ver al campeón.</p>
        </div>
      ) : (
        /* Controles de la ronda actual */
        <div className="card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-gray-800">Ronda {rondaActual}</h3>
            <RondaBadge numero={rondaActual} completada={rondaCompletada} activa={!rondaCompletada} />
          </div>

          {!rondaCompletada && (
            <div className="grid grid-cols-1 gap-2">
              {/* Generar pareos Swiss */}
              <button
                onClick={generarPareos}
                disabled={loadingPareos || loading}
                className="flex items-center gap-3 p-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white transition-all active:scale-95 disabled:opacity-60"
              >
                <span className="text-2xl">{loadingPareos ? '⏳' : '🔀'}</span>
                <div className="text-left">
                  <p className="font-semibold text-sm">{loadingPareos ? 'Generando pareos...' : 'Generar Pareos Swiss'}</p>
                  <p className="text-xs opacity-80">Crea enfrentamientos para esta ronda</p>
                </div>
              </button>

              {/* Completar ronda */}
              {!confirmarCompletar ? (
                <button
                  onClick={() => setConfirmarCompletar(true)}
                  disabled={loading}
                  className="flex items-center gap-3 p-3 rounded-xl bg-green-600 hover:bg-green-700 text-white transition-all active:scale-95 disabled:opacity-60"
                >
                  <span className="text-2xl">✅</span>
                  <div className="text-left">
                    <p className="font-semibold text-sm">Completar Ronda {rondaActual}</p>
                    <p className="text-xs opacity-80">Marca la ronda como terminada</p>
                  </div>
                </button>
              ) : (
                <div className="border-2 border-green-500 rounded-xl p-3 bg-green-50">
                  <p className="text-sm font-medium text-green-800 mb-2">¿Confirmar completar Ronda {rondaActual}?</p>
                  <div className="flex gap-2">
                    <button onClick={completarRonda} disabled={loading} className="flex-1 btn-primary text-sm py-2">
                      {loading ? 'Completando...' : 'Sí, completar'}
                    </button>
                    <button onClick={() => setConfirmarCompletar(false)} className="flex-1 btn-ghost text-sm py-2">Cancelar</button>
                  </div>
                </div>
              )}
            </div>
          )}

          {rondaCompletada && rondaActual < rondasTotales && (
            <div className="bg-green-50 border border-green-200 rounded-xl p-3 text-sm text-green-800">
              <p className="font-semibold">✅ Ronda {rondaActual} completada</p>
              <p className="mt-1 text-xs">Genera pareos para comenzar la Ronda {rondaActual + 1}.</p>
            </div>
          )}

          {/* Reset ronda (peligroso) */}
          <div className="border-t pt-3">
            {!confirmarReset ? (
              <button
                onClick={() => setConfirmarReset(true)}
                className="text-xs text-red-500 hover:text-red-700 underline"
              >
                🔄 Reiniciar ronda actual
              </button>
            ) : (
              <div className="border border-red-300 rounded-xl p-3 bg-red-50">
                <p className="text-sm font-medium text-red-800 mb-2">⚠️ ¿Borrar partidas de la Ronda {rondaActual}?</p>
                <div className="flex gap-2">
                  <button onClick={resetearRonda} disabled={loading} className="flex-1 bg-red-600 hover:bg-red-700 text-white text-sm py-2 rounded-lg font-medium">
                    {loading ? 'Reiniciando...' : 'Sí, reiniciar'}
                  </button>
                  <button onClick={() => setConfirmarReset(false)} className="flex-1 btn-ghost text-sm py-2">Cancelar</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Pareos generados (inline) */}
      {pareos.length > 0 && !rondaSeleccionada && (
        <div>
          <h3 className="text-sm font-semibold text-gray-600 uppercase tracking-wide px-1 mb-2">
            Pareos Ronda {rondaActual}
          </h3>
          <div className="space-y-2">
            {pareos.map((p, i) => <PareoCard key={i} pareo={p} index={i} />)}
          </div>
        </div>
      )}

      {/* Historial de rondas */}
      <div>
        <h3 className="text-sm font-semibold text-gray-600 uppercase tracking-wide px-1 mb-2">Historial de Rondas</h3>
        {rondas.length === 0 ? (
          <div className="card p-4 text-center text-gray-400 text-sm">
            Aún no se han generado rondas. Usa el botón de arriba para comenzar.
          </div>
        ) : (
          <div className="space-y-2">
            {[...rondas].reverse().map(ronda => (
              <div key={ronda.numero}>
                <button
                  onClick={() => cargarPareoDeRonda(ronda)}
                  className={`w-full card p-3 flex items-center justify-between hover:shadow-md transition-all text-left ${rondaSeleccionada === ronda.numero ? 'ring-2 ring-blue-400' : ''}`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm
                      ${ronda.completada ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                      {ronda.numero}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-800 text-sm">Ronda {ronda.numero}</p>
                      <p className="text-xs text-gray-400">
                        {ronda.created_at ? new Date(ronda.created_at).toLocaleDateString('es-DO') : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <RondaBadge numero={ronda.numero} completada={ronda.completada} />
                    <span className="text-gray-400 text-xs">{rondaSeleccionada === ronda.numero ? '▲' : '▼'}</span>
                  </div>
                </button>

                {/* Partidas de esta ronda */}
                {rondaSeleccionada === ronda.numero && pareos.length > 0 && (
                  <div className="mt-2 ml-3 space-y-2">
                    {pareos.map((p, i) => (
                      <div key={i} className="card p-3 border-l-4 border-gray-300">
                        <div className="flex items-center gap-1 mb-1">
                          <span className="text-xs font-bold text-gray-500 bg-gray-100 px-2 py-0.5 rounded">Mesa {p.mesa}</span>
                          {p.completada && <span className="text-xs text-green-600">✓</span>}
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className={`font-medium ${p.puntos1 > p.puntos2 ? 'text-green-700' : 'text-gray-700'}`}>{p.jugador1}</span>
                          {p.completada ? (
                            <span className="text-xs font-bold text-gray-600 px-2">{p.puntos1} - {p.puntos2}</span>
                          ) : (
                            <span className="text-xs text-gray-400 px-2">vs</span>
                          )}
                          <span className={`font-medium text-right ${p.puntos2 > p.puntos1 ? 'text-green-700' : 'text-gray-700'}`}>{p.jugador2}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="h-2" />
    </div>
  )
}
