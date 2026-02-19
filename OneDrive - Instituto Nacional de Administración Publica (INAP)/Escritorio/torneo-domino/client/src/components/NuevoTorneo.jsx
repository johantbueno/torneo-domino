import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { torneoApi } from '../services/api.js'
import useTorneoStore from '../stores/torneoStore.js'

export default function NuevoTorneo() {
  const navigate = useNavigate()
  const fetchTorneo = useTorneoStore(s => s.fetchTorneo)
  const [form, setForm] = useState({
    nombre: '',
    fecha: new Date().toISOString().split('T')[0],
    rondas_totales: 7
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')
    if (!form.nombre.trim()) return setError('El nombre del torneo es requerido')
    setLoading(true)
    try {
      await torneoApi.create(form)
      await fetchTorneo()
      navigate('/')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-700 to-blue-900 flex items-center justify-center p-4">
      <div className="card w-full max-w-md p-6">
        <div className="text-center mb-6">
          <div className="text-5xl mb-2">🎲</div>
          <h2 className="text-2xl font-bold text-gray-900">Nuevo Torneo</h2>
          <p className="text-gray-500 text-sm mt-1">Configura tu torneo de dominó</p>
        </div>

        {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-sm mb-4">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Nombre del torneo *</label>
            <input className="input" placeholder="Ej: Torneo Dominó Feb 2026"
              value={form.nombre} onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))} autoFocus />
          </div>

          <div>
            <label className="label">Fecha</label>
            <input type="date" className="input"
              value={form.fecha} onChange={e => setForm(f => ({ ...f, fecha: e.target.value }))} />
          </div>

          <div>
            <label className="label">Número de rondas</label>
            <select className="input" value={form.rondas_totales}
              onChange={e => setForm(f => ({ ...f, rondas_totales: Number(e.target.value) }))}>
              {[5, 6, 7, 8, 9, 10].map(n => <option key={n} value={n}>{n} rondas</option>)}
            </select>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" className="btn-ghost flex-1" onClick={() => navigate('/')}>Cancelar</button>
            <button type="submit" className="btn-primary flex-1 btn-lg" disabled={loading}>
              {loading ? 'Creando...' : 'Crear Torneo 🚀'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
