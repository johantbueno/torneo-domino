import React, { useEffect, useState } from 'react'
import useTorneoStore from '../stores/torneoStore.js'
import { partidasApi } from '../services/api.js'

const LETRAS_MESA = ['A', 'B', 'C', 'D']

function generarMesas(numJugadores) {
  const mesas = []
  const num = Math.ceil(numJugadores / 2)
  for (let i = 1; mesas.length < num; i++) {
    for (const l of LETRAS_MESA) { mesas.push(`${i}${l}`); if (mesas.length >= num) break }
  }
  return mesas
}

function ResultadoBadge({ p1, p2 }) {
  if (p1 === '' || p2 === '' || isNaN(p1) || isNaN(p2)) return null
  const n1 = Number(p1), n2 = Number(p2)
  if (n1 > n2) return <span className="badge bg-green-100 text-green-700">Gana Jugador 1 ({n1}–{n2})</span>
  if (n2 > n1) return <span className="badge bg-blue-100 text-blue-700">Gana Jugador 2 ({n2}–{n1})</span>
  return <span className="badge bg-gray-100 text-gray-600">Empate ({n1}–{n2})</span>
}

export default function CapturaResultados() {
  const { torneo, jugadores, fetchJugadores } = useTorneoStore()
  const [form, setForm] = useState({ ronda: '', mesa: '', jugador1_id: '', jugador2_id: '', puntos1: '', puntos2: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [recientes, setRecientes] = useState([])
  const [editandoId, setEditandoId] = useState(null)

  useEffect(() => { if (torneo) { fetchJugadores(); cargarRecientes() } }, [torneo])

  useEffect(() => {
    if (torneo?.ronda_actual) setForm(f => ({ ...f, ronda: torneo.ronda_actual }))
  }, [torneo])

  const cargarRecientes = async () => {
    if (!torneo) return
    try {
      const res = await partidasApi.getAll(torneo.id)
      const sorted = [...(res.data || [])].sort((a, b) => b.id - a.id).slice(0, 8)
      setRecientes(sorted)
    } catch {}
  }

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')
    const { ronda, mesa, jugador1_id, jugador2_id, puntos1, puntos2 } = form
    if (!ronda || !mesa || !jugador1_id || !jugador2_id) return setError('Todos los campos son requeridos')
    if (jugador1_id === jugador2_id) return setError('Los jugadores deben ser diferentes')
    const p1 = Number(puntos1), p2 = Number(puntos2)
    if (isNaN(p1) || isNaN(p2) || p1 < 0 || p1 > 200 || p2 < 0 || p2 > 200) return setError('Puntos deben estar entre 0 y 200')

    setLoading(true)
    try {
      if (editandoId) {
        await partidasApi.update(editandoId, { puntos1: p1, puntos2: p2 })
        setEditandoId(null)
      } else {
        await partidasApi.create({ torneo_id: torneo.id, ronda: Number(ronda), mesa, jugador1_id: Number(jugador1_id), jugador2_id: Number(jugador2_id), puntos1: p1, puntos2: p2 })
      }
      setForm(f => ({ ...f, jugador1_id: '', jugador2_id: '', puntos1: '', puntos2: '', mesa: '' }))
      await cargarRecientes()
    } catch (err) { setError(err.message) }
    finally { setLoading(false) }
  }

  const handleEliminar = async id => {
    if (!confirm('¿Eliminar este resultado?')) return
    await partidasApi.delete(id)
    await cargarRecientes()
  }

  const handleEditar = p => {
    setEditandoId(p.id)
    setForm({ ronda: p.ronda, mesa: p.mesa, jugador1_id: String(p.jugador1_id), jugador2_id: String(p.jugador2_id), puntos1: String(p.puntos1), puntos2: String(p.puntos2) })
    setError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const mesas = generarMesas(jugadores.length || 30)
  const jugadoresActivos = jugadores.filter(j => j.activo !== 0)

  // Jugadores disponibles: excluir el seleccionado en el otro campo
  const j1Options = jugadoresActivos.filter(j => String(j.id) !== form.jugador2_id)
  const j2Options = jugadoresActivos.filter(j => String(j.id) !== form.jugador1_id)

  if (!torneo) return <div className="p-6 text-center text-gray-500">No hay torneo activo.</div>

  return (
    <div className="p-4 max-w-lg mx-auto">
      <h2 className="text-xl font-bold text-gray-900 mb-4">
        {editandoId ? '✏️ Editar Resultado' : '📝 Capturar Resultado'}
      </h2>

      <div className="card p-4 mb-4">
        {error && <div className="bg-red-50 text-red-700 border border-red-200 rounded-lg p-3 text-sm mb-3">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Ronda</label>
              <select className="input" value={form.ronda}
                onChange={e => setForm(f => ({ ...f, ronda: e.target.value }))} disabled={!!editandoId}>
                <option value="">Seleccionar</option>
                {Array.from({ length: torneo.rondas_totales }, (_, i) => i + 1).map(r => (
                  <option key={r} value={r}>Ronda {r}{r === torneo.ronda_actual ? ' (actual)' : ''}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Mesa</label>
              <select className="input" value={form.mesa}
                onChange={e => setForm(f => ({ ...f, mesa: e.target.value }))} disabled={!!editandoId}>
                <option value="">Seleccionar</option>
                {mesas.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
          </div>

          {/* Jugador 1 */}
          <div className="bg-blue-50 rounded-xl p-3 space-y-2">
            <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide">Jugador 1</p>
            <select className="input" value={form.jugador1_id}
              onChange={e => setForm(f => ({ ...f, jugador1_id: e.target.value }))} disabled={!!editandoId}>
              <option value="">Seleccionar jugador...</option>
              {j1Options.map(j => <option key={j.id} value={j.id}>{j.nombre}{j.mesa ? ` (${j.mesa})` : ''}</option>)}
            </select>
            <div>
              <label className="label text-blue-700">Puntos</label>
              <input type="number" className="input text-lg font-bold" min="0" max="200" placeholder="0–200"
                value={form.puntos1} onChange={e => setForm(f => ({ ...f, puntos1: e.target.value }))} />
            </div>
          </div>

          <div className="text-center text-gray-400 font-bold text-lg">⚔️ VS</div>

          {/* Jugador 2 */}
          <div className="bg-green-50 rounded-xl p-3 space-y-2">
            <p className="text-xs font-semibold text-green-700 uppercase tracking-wide">Jugador 2</p>
            <select className="input" value={form.jugador2_id}
              onChange={e => setForm(f => ({ ...f, jugador2_id: e.target.value }))} disabled={!!editandoId}>
              <option value="">Seleccionar jugador...</option>
              {j2Options.map(j => <option key={j.id} value={j.id}>{j.nombre}{j.mesa ? ` (${j.mesa})` : ''}</option>)}
            </select>
            <div>
              <label className="label text-green-700">Puntos</label>
              <input type="number" className="input text-lg font-bold" min="0" max="200" placeholder="0–200"
                value={form.puntos2} onChange={e => setForm(f => ({ ...f, puntos2: e.target.value }))} />
            </div>
          </div>

          {/* Resultado preview */}
          <div className="text-center py-1">
            <ResultadoBadge p1={form.puntos1} p2={form.puntos2} />
          </div>

          <div className="flex gap-2 pt-1">
            {editandoId && (
              <button type="button" className="btn-ghost flex-1"
                onClick={() => { setEditandoId(null); setForm(f => ({ ...f, jugador1_id: '', jugador2_id: '', puntos1: '', puntos2: '', mesa: '' })); setError('') }}>
                Cancelar
              </button>
            )}
            <button type="submit" className="btn-success flex-1 btn-lg" disabled={loading}>
              {loading ? 'Guardando...' : editandoId ? '💾 Actualizar' : '✅ Guardar Resultado'}
            </button>
          </div>
        </form>
      </div>

      {/* Resultados recientes */}
      {recientes.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-gray-600 uppercase tracking-wide mb-2">Últimos resultados</h3>
          <div className="space-y-2">
            {recientes.map(p => (
              <div key={p.id} className="card p-3 flex items-center justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="badge bg-gray-100 text-gray-600 text-xs shrink-0">R{p.ronda} · {p.mesa}</span>
                  </div>
                  <div className="mt-1 text-sm">
                    <span className={p.puntos1 > p.puntos2 ? 'font-bold text-green-700' : 'text-gray-700'}>{p.jugador1_nombre}</span>
                    <span className="text-gray-400 mx-2 font-mono">{p.puntos1}–{p.puntos2}</span>
                    <span className={p.puntos2 > p.puntos1 ? 'font-bold text-green-700' : 'text-gray-700'}>{p.jugador2_nombre}</span>
                  </div>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button onClick={() => handleEditar(p)} className="text-gray-400 hover:text-blue-600 p-1.5 rounded text-sm">✏️</button>
                  <button onClick={() => handleEliminar(p.id)} className="text-gray-400 hover:text-red-600 p-1.5 rounded text-sm">🗑️</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="h-4" />
    </div>
  )
}
