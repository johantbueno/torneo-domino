import React, { useEffect, useState, useCallback } from 'react'
import useTorneoStore from '../stores/torneoStore.js'
import { partidasApi, jugadoresApi } from '../services/api.js'

function MesaCard({ mesa, jugadores, partida, onCapturar }) {
  const j1 = jugadores.find(j => j.mesa === mesa && (!partida || j.id === partida.jugador1_id || j.id === partida.jugador2_id))
  const j2 = jugadores.filter(j => j.mesa === mesa)

  // Todos los jugadores de esta mesa
  const jugadoresMesa = jugadores.filter(j => j.mesa === mesa)
  const completada = !!partida

  const stateStyle = completada
    ? 'border-green-200 bg-green-50'
    : jugadoresMesa.length >= 2 ? 'border-blue-200 bg-blue-50' : 'border-gray-200 bg-gray-50'

  return (
    <div className={`rounded-xl border-2 p-4 transition-all ${stateStyle}`}>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold text-gray-800 text-lg">Mesa {mesa}</h3>
        <span className={`badge text-xs ${completada ? 'bg-green-100 text-green-700' : jugadoresMesa.length >= 2 ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-500'}`}>
          {completada ? '✅ Completada' : jugadoresMesa.length >= 2 ? '🎲 En juego' : '⏳ Pendiente'}
        </span>
      </div>

      {jugadoresMesa.length === 0 ? (
        <p className="text-gray-400 text-sm text-center py-2">Sin jugadores asignados</p>
      ) : (
        <div className="space-y-2">
          {jugadoresMesa.map((j, idx) => {
            const puntos = partida
              ? (j.id === partida.jugador1_id ? partida.puntos1 : j.id === partida.jugador2_id ? partida.puntos2 : null)
              : null
            const gano = partida && puntos !== null && (
              (j.id === partida.jugador1_id && partida.puntos1 > partida.puntos2) ||
              (j.id === partida.jugador2_id && partida.puntos2 > partida.puntos1)
            )
            return (
              <div key={j.id} className={`flex items-center justify-between rounded-lg px-3 py-2 ${gano ? 'bg-green-100' : 'bg-white/60'}`}>
                <div className="flex items-center gap-2">
                  {gano && <span className="text-yellow-500 text-sm">🏆</span>}
                  <span className="text-sm font-medium text-gray-800">{j.nombre}</span>
                </div>
                {puntos !== null && (
                  <span className={`font-bold text-sm ${gano ? 'text-green-700' : 'text-gray-600'}`}>{puntos} pts</span>
                )}
              </div>
            )
          })}
        </div>
      )}

      {!completada && jugadoresMesa.length >= 2 && (
        <button onClick={() => onCapturar(mesa, jugadoresMesa)}
          className="mt-3 w-full btn-primary text-sm py-2">
          📝 Capturar
        </button>
      )}
    </div>
  )
}

function CapturaRapidaModal({ torneo, ronda, mesa, jugadores, onSave, onClose }) {
  const [form, setForm] = useState({
    jugador1_id: jugadores[0]?.id || '',
    jugador2_id: jugadores[1]?.id || '',
    puntos1: '', puntos2: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async e => {
    e.preventDefault()
    const p1 = Number(form.puntos1), p2 = Number(form.puntos2)
    if (!form.jugador1_id || !form.jugador2_id) return setError('Selecciona ambos jugadores')
    if (isNaN(p1) || isNaN(p2) || p1 < 0 || p1 > 200 || p2 < 0 || p2 > 200) return setError('Puntos inválidos (0-200)')
    setLoading(true); setError('')
    try {
      await partidasApi.create({ torneo_id: torneo.id, ronda, mesa, jugador1_id: Number(form.jugador1_id), jugador2_id: Number(form.jugador2_id), puntos1: p1, puntos2: p2 })
      onSave()
    } catch (err) { setError(err.message) }
    finally { setLoading(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl w-full max-w-sm p-5">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-lg">Mesa {mesa} · Ronda {ronda}</h3>
          <button onClick={onClose} className="text-gray-400 text-2xl leading-none hover:text-gray-600">×</button>
        </div>
        {error && <div className="bg-red-50 text-red-700 border border-red-200 rounded p-2 text-sm mb-3">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-3">
          {[1, 2].map(n => (
            <div key={n} className={`p-3 rounded-xl ${n === 1 ? 'bg-blue-50' : 'bg-green-50'}`}>
              <p className="text-xs font-semibold mb-2 ${n === 1 ? 'text-blue-700' : 'text-green-700'}">Jugador {n}</p>
              <select className="input mb-2" value={form[`jugador${n}_id`]}
                onChange={e => setForm(f => ({ ...f, [`jugador${n}_id`]: e.target.value }))}>
                {jugadores.map(j => <option key={j.id} value={j.id}>{j.nombre}</option>)}
              </select>
              <input type="number" className="input font-bold text-lg" min="0" max="200" placeholder="Puntos"
                value={form[`puntos${n}`]} onChange={e => setForm(f => ({ ...f, [`puntos${n}`]: e.target.value }))} />
            </div>
          ))}
          <div className="flex gap-2 pt-1">
            <button type="button" className="btn-ghost flex-1" onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn-success flex-1" disabled={loading}>
              {loading ? '...' : '✅ Guardar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function VistaMesas() {
  const { torneo, jugadores, fetchJugadores } = useTorneoStore()
  const [partidas, setPartidas] = useState([])
  const [ronda, setRonda] = useState('')
  const [capturaModal, setCapturaModal] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (torneo) {
      fetchJugadores()
      if (torneo.ronda_actual) setRonda(torneo.ronda_actual)
    }
  }, [torneo])

  const cargar = useCallback(async () => {
    if (!torneo) return
    setLoading(true)
    try {
      const res = await partidasApi.getAll(torneo.id, ronda || undefined)
      setPartidas(res.data || [])
    } catch {}
    finally { setLoading(false) }
  }, [torneo, ronda])

  useEffect(() => { cargar() }, [cargar])

  // Auto-refresh cada 15 segundos
  useEffect(() => {
    const interval = setInterval(cargar, 15000)
    return () => clearInterval(interval)
  }, [cargar])

  const mesasUnicas = [...new Set(jugadores.filter(j => j.mesa).map(j => j.mesa))].sort((a, b) => {
    const numA = parseInt(a), numB = parseInt(b)
    if (numA !== numB) return numA - numB
    return a.localeCompare(b)
  })

  const getPartidaMesa = (mesa) => partidas.find(p => p.mesa === mesa && (!ronda || p.ronda === Number(ronda)))

  if (!torneo) return <div className="p-6 text-center text-gray-500">No hay torneo activo.</div>

  return (
    <div className="p-4 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-gray-900">🎲 Mesas</h2>
        <button onClick={cargar} className="btn-ghost text-sm">{loading ? '⏳' : '🔄'}</button>
      </div>

      <div className="flex gap-2 mb-4">
        <select className="input w-auto text-sm" value={ronda} onChange={e => setRonda(e.target.value)}>
          <option value="">Todas las rondas</option>
          {Array.from({ length: torneo.rondas_totales }, (_, i) => i + 1).map(r => (
            <option key={r} value={r}>Ronda {r}{r === torneo.ronda_actual ? ' ✓' : ''}</option>
          ))}
        </select>
        <div className="flex items-center gap-3 text-xs text-gray-500">
          <span>✅ {partidas.filter(p => !ronda || p.ronda === Number(ronda)).length} completadas</span>
          <span>⏳ {Math.max(0, mesasUnicas.length - partidas.filter(p => !ronda || p.ronda === Number(ronda)).length)} pendientes</span>
        </div>
      </div>

      {mesasUnicas.length === 0 ? (
        <div className="card p-8 text-center text-gray-400">
          <div className="text-4xl mb-2">🎲</div>
          <p>No hay mesas asignadas. Ve a Jugadores y usa "Asignar Mesas".</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {mesasUnicas.map(mesa => (
            <MesaCard key={mesa} mesa={mesa} jugadores={jugadores}
              partida={getPartidaMesa(mesa)}
              onCapturar={(m, js) => setCapturaModal({ mesa: m, jugadores: js })} />
          ))}
        </div>
      )}

      {capturaModal && (
        <CapturaRapidaModal torneo={torneo} ronda={Number(ronda) || torneo.ronda_actual}
          mesa={capturaModal.mesa} jugadores={capturaModal.jugadores}
          onSave={() => { setCapturaModal(null); cargar() }}
          onClose={() => setCapturaModal(null)} />
      )}
      <div className="h-4" />
    </div>
  )
}
