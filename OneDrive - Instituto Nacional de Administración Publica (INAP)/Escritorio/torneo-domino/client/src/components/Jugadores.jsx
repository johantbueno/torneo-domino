import React, { useEffect, useState } from 'react'
import useTorneoStore from '../stores/torneoStore.js'
import { jugadoresApi } from '../services/api.js'

const LETRAS_MESA = ['A', 'B', 'C', 'D']

function generarOpcionesMesas(n = 20) {
  const opts = []
  for (let i = 1; opts.length < n; i++) {
    for (const l of LETRAS_MESA) { opts.push(`${i}${l}`); if (opts.length >= n) break }
  }
  return opts
}

const MESAS_OPCIONES = generarOpcionesMesas(40)

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4">
      <div className="card w-full max-w-md p-5 animate-slide-up">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">×</button>
        </div>
        {children}
      </div>
    </div>
  )
}

function JugadorForm({ torneo, jugador, onSave, onClose }) {
  const [form, setForm] = useState({ nombre: jugador?.nombre || '', numero: jugador?.numero || '', mesa: jugador?.mesa || '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async e => {
    e.preventDefault()
    if (!form.nombre.trim()) return setError('El nombre es requerido')
    setLoading(true); setError('')
    try {
      if (jugador) {
        await jugadoresApi.update(jugador.id, { nombre: form.nombre, numero: form.numero || null, mesa: form.mesa || null })
      } else {
        await jugadoresApi.create({ torneo_id: torneo.id, nombre: form.nombre, numero: form.numero || null, mesa: form.mesa || null })
      }
      onSave()
    } catch (err) { setError(err.message) }
    finally { setLoading(false) }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {error && <div className="bg-red-50 text-red-700 border border-red-200 rounded-lg p-3 text-sm">{error}</div>}
      <div>
        <label className="label">Nombre *</label>
        <input className="input" placeholder="Ej: 26-Reyes23" value={form.nombre}
          onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))} autoFocus />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Número</label>
          <input type="number" className="input" placeholder="26" min="1" value={form.numero}
            onChange={e => setForm(f => ({ ...f, numero: e.target.value }))} />
        </div>
        <div>
          <label className="label">Mesa</label>
          <select className="input" value={form.mesa} onChange={e => setForm(f => ({ ...f, mesa: e.target.value }))}>
            <option value="">Sin asignar</option>
            {MESAS_OPCIONES.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
      </div>
      <div className="flex gap-2 pt-1">
        <button type="button" className="btn-ghost flex-1" onClick={onClose}>Cancelar</button>
        <button type="submit" className="btn-primary flex-1" disabled={loading}>
          {loading ? 'Guardando...' : jugador ? 'Actualizar' : 'Agregar'}
        </button>
      </div>
    </form>
  )
}

function ImportarModal({ torneo, onSave, onClose }) {
  const [texto, setTexto] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleImportar = async () => {
    setError('')
    if (!texto.trim()) return setError('Ingresa los datos a importar')
    let lista = []
    try {
      // Intentar JSON primero
      lista = JSON.parse(texto)
    } catch {
      // Intentar CSV: nombre,numero,mesa (una por línea)
      lista = texto.split('\n').filter(l => l.trim()).map(l => {
        const parts = l.split(',').map(p => p.trim().replace(/^"|"$/g, ''))
        return { nombre: parts[0], numero: parts[1] ? Number(parts[1]) : null, mesa: parts[2] || null }
      })
    }

    if (!Array.isArray(lista) || lista.length === 0) return setError('Formato inválido')
    const invalidos = lista.filter(j => !j.nombre)
    if (invalidos.length) return setError(`${invalidos.length} registros sin nombre`)

    setLoading(true)
    try {
      await jugadoresApi.importar(torneo.id, lista)
      onSave()
    } catch (err) { setError(err.message) }
    finally { setLoading(false) }
  }

  return (
    <div className="space-y-3">
      {error && <div className="bg-red-50 text-red-700 border border-red-200 rounded-lg p-3 text-sm">{error}</div>}
      <p className="text-sm text-gray-600">Pega una lista en formato CSV o JSON:</p>
      <div className="bg-gray-50 rounded-lg p-3 text-xs text-gray-500 font-mono">
        CSV: nombre,numero,mesa<br/>
        26-Reyes23,26,1A<br/>
        5-Rafael Reyes,5,1B<br/><br/>
        JSON: {JSON.stringify([{nombre:"Juan",numero:1,mesa:"1A"}])}
      </div>
      <textarea className="input font-mono text-sm" rows={8} placeholder="Pega aquí..."
        value={texto} onChange={e => setTexto(e.target.value)} />
      <div className="flex gap-2">
        <button className="btn-ghost flex-1" onClick={onClose}>Cancelar</button>
        <button className="btn-primary flex-1" onClick={handleImportar} disabled={loading}>
          {loading ? 'Importando...' : 'Importar'}
        </button>
      </div>
    </div>
  )
}

export default function Jugadores() {
  const { torneo, jugadores, setJugadores, fetchJugadores } = useTorneoStore()
  const [busqueda, setBusqueda] = useState('')
  const [modal, setModal] = useState(null) // null | 'nuevo' | 'editar' | 'importar'
  const [jugadorEdit, setJugadorEdit] = useState(null)
  const [asignando, setAsignando] = useState(false)

  useEffect(() => { if (torneo) fetchJugadores() }, [torneo])

  const handleSave = async () => {
    setModal(null); setJugadorEdit(null)
    await fetchJugadores()
  }

  const handleEliminar = async (j) => {
    if (!confirm(`¿Eliminar a ${j.nombre}?`)) return
    await jugadoresApi.delete(j.id)
    await fetchJugadores()
  }

  const handleAsignarMesas = async () => {
    if (!torneo) return
    setAsignando(true)
    try {
      const res = await jugadoresApi.asignarMesas(torneo.id)
      setJugadores(res.data)
    } catch (e) { alert(e.message) }
    finally { setAsignando(false) }
  }

  const filtrados = jugadores.filter(j =>
    j.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
    (j.mesa && j.mesa.toLowerCase().includes(busqueda.toLowerCase())) ||
    (j.numero && String(j.numero).includes(busqueda))
  )

  if (!torneo) return (
    <div className="p-6 text-center text-gray-500">
      <p>No hay torneo activo. <a href="/nuevo-torneo" className="text-blue-600 underline">Crea uno</a>.</p>
    </div>
  )

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-gray-900">Jugadores <span className="text-gray-400 text-base font-normal">({jugadores.length})</span></h2>
      </div>

      {/* Search bar */}
      <input className="input mb-3" placeholder="🔍 Buscar jugador, mesa o número..."
        value={busqueda} onChange={e => setBusqueda(e.target.value)} />

      {/* Action buttons */}
      <div className="flex gap-2 mb-4 flex-wrap">
        <button className="btn-primary" onClick={() => setModal('nuevo')}>+ Agregar</button>
        <button className="btn-ghost" onClick={() => setModal('importar')}>📋 Importar</button>
        <button className="btn-ghost" onClick={handleAsignarMesas} disabled={asignando}>
          {asignando ? '⏳ Asignando...' : '🎲 Asignar Mesas'}
        </button>
      </div>

      {/* Lista */}
      {filtrados.length === 0 ? (
        <div className="card p-8 text-center text-gray-400">
          {jugadores.length === 0
            ? <><div className="text-4xl mb-2">👥</div><p>Aún no hay jugadores registrados</p></>
            : <p>No se encontraron resultados para "{busqueda}"</p>
          }
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold text-gray-600">#</th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-600">Nombre</th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-600">Mesa</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((j, idx) => (
                  <tr key={j.id} className={`border-b border-gray-50 hover:bg-gray-50 transition-colors ${idx % 2 === 0 ? '' : 'bg-gray-50/50'}`}>
                    <td className="px-4 py-3 text-gray-400 font-mono text-xs">{j.numero || '—'}</td>
                    <td className="px-4 py-3 font-medium text-gray-900">{j.nombre}</td>
                    <td className="px-4 py-3">
                      {j.mesa
                        ? <span className="badge bg-blue-100 text-blue-700">{j.mesa}</span>
                        : <span className="text-gray-300 text-xs">Sin mesa</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1 justify-end">
                        <button onClick={() => { setJugadorEdit(j); setModal('editar') }}
                          className="text-gray-400 hover:text-blue-600 p-1.5 rounded transition-colors" title="Editar">✏️</button>
                        <button onClick={() => handleEliminar(j)}
                          className="text-gray-400 hover:text-red-600 p-1.5 rounded transition-colors" title="Eliminar">🗑️</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modals */}
      {(modal === 'nuevo' || modal === 'editar') && (
        <Modal title={modal === 'nuevo' ? 'Agregar Jugador' : 'Editar Jugador'} onClose={() => setModal(null)}>
          <JugadorForm torneo={torneo} jugador={jugadorEdit} onSave={handleSave} onClose={() => setModal(null)} />
        </Modal>
      )}
      {modal === 'importar' && (
        <Modal title="Importar Jugadores" onClose={() => setModal(null)}>
          <ImportarModal torneo={torneo} onSave={handleSave} onClose={() => setModal(null)} />
        </Modal>
      )}
    </div>
  )
}
