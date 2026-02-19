import React, { useEffect, useState, useCallback } from 'react'
import useTorneoStore from '../stores/torneoStore.js'
import { estadisticasApi } from '../services/api.js'

const MEDALLAS = { 1: '🥇', 2: '🥈', 3: '🥉' }

function exportarCSV(datos, nombre) {
  const header = 'POS,NOMBRE,MESA,JJ,JG,JP,PAF,PEC,PUNTOS,EFECTIVIDAD\n'
  const rows = datos.map(e =>
    `${e.posicion},"${e.nombre}",${e.mesa || ''},${e.jj},${e.jg},${e.jp},${e.paf},${e.pec},${e.puntos},${e.efectividad}`
  ).join('\n')
  const blob = new Blob([header + rows], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a'); a.href = url
  a.download = `posiciones-${nombre}-${Date.now()}.csv`; a.click()
  URL.revokeObjectURL(url)
}

export default function TablaPosiciones() {
  const { torneo } = useTorneoStore()
  const [estadisticas, setEstadisticas] = useState([])
  const [ronda, setRonda] = useState('')
  const [loading, setLoading] = useState(false)
  const [lastUpdate, setLastUpdate] = useState(null)
  const [vistaMovil, setVistaMovil] = useState(true)

  const cargar = useCallback(async () => {
    if (!torneo) return
    setLoading(true)
    try {
      const res = await estadisticasApi.getTabla(torneo.id, ronda || undefined)
      setEstadisticas(res.data || [])
      setLastUpdate(new Date())
    } catch {}
    finally { setLoading(false) }
  }, [torneo, ronda])

  useEffect(() => { cargar() }, [cargar])

  // Auto-refresh cada 30 segundos
  useEffect(() => {
    const interval = setInterval(cargar, 30000)
    return () => clearInterval(interval)
  }, [cargar])

  const rowBg = (pos, puntos) => {
    if (pos === 1) return 'bg-yellow-50 border-l-4 border-yellow-400'
    if (pos === 2) return 'bg-gray-50 border-l-4 border-gray-400'
    if (pos === 3) return 'bg-orange-50 border-l-4 border-orange-400'
    if (puntos > 0) return 'bg-green-50/30'
    if (puntos < 0) return 'bg-red-50/30'
    return ''
  }

  if (!torneo) return <div className="p-6 text-center text-gray-500">No hay torneo activo.</div>

  return (
    <div className="p-4 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-xl font-bold text-gray-900">📊 Posiciones</h2>
        <div className="flex gap-2 items-center">
          <button onClick={cargar} className="btn-ghost text-sm" title="Actualizar">
            {loading ? '⏳' : '🔄'}
          </button>
          <button onClick={() => setVistaMovil(v => !v)} className="btn-ghost text-sm md:hidden">
            {vistaMovil ? '📋 Completa' : '📱 Simple'}
          </button>
        </div>
      </div>

      {/* Filtro ronda */}
      <div className="flex gap-2 mb-4 flex-wrap items-center">
        <select className="input w-auto text-sm" value={ronda} onChange={e => setRonda(e.target.value)}>
          <option value="">Todas las rondas</option>
          {Array.from({ length: torneo.rondas_totales }, (_, i) => i + 1).map(r => (
            <option key={r} value={r}>Ronda {r}</option>
          ))}
        </select>
        <button onClick={() => exportarCSV(estadisticas, torneo.nombre)}
          className="btn-ghost text-sm" disabled={estadisticas.length === 0}>
          📥 CSV
        </button>
        {lastUpdate && (
          <span className="text-xs text-gray-400">Actualizado: {lastUpdate.toLocaleTimeString('es-DO')}</span>
        )}
      </div>

      {/* Tabla */}
      {estadisticas.length === 0 ? (
        <div className="card p-8 text-center text-gray-400">
          <div className="text-4xl mb-2">📊</div>
          <p>No hay datos aún. Captura los primeros resultados.</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          {/* Desktop / tabla completa */}
          <div className={`overflow-x-auto ${vistaMovil ? 'hidden md:block' : 'block'}`}>
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  {['POS', 'NOMBRE', 'MESA', 'JJ', 'JG', 'JP', 'PAF', 'PEC', 'PUNTOS', 'EFEC'].map(h => (
                    <th key={h} className="px-3 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {estadisticas.map(e => (
                  <tr key={e.jugador_id} className={`border-b border-gray-50 transition-colors hover:brightness-95 ${rowBg(e.posicion, e.puntos)}`}>
                    <td className="px-3 py-2.5 font-bold text-gray-700">
                      {MEDALLAS[e.posicion] || e.posicion}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-gray-900 whitespace-nowrap">{e.nombre}</td>
                    <td className="px-3 py-2.5">
                      {e.mesa ? <span className="badge bg-blue-100 text-blue-700">{e.mesa}</span> : <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-3 py-2.5 text-center font-mono text-gray-600">{e.jj}</td>
                    <td className="px-3 py-2.5 text-center font-mono text-green-600 font-semibold">{e.jg}</td>
                    <td className="px-3 py-2.5 text-center font-mono text-red-500">{e.jp}</td>
                    <td className="px-3 py-2.5 text-center font-mono text-gray-600">{e.paf}</td>
                    <td className="px-3 py-2.5 text-center font-mono text-gray-600">{e.pec}</td>
                    <td className="px-3 py-2.5 text-center font-mono font-bold">
                      <span className={e.puntos > 0 ? 'text-green-600' : e.puntos < 0 ? 'text-red-500' : 'text-gray-600'}>{e.puntos}</span>
                    </td>
                    <td className="px-3 py-2.5 text-center font-mono text-blue-600 font-semibold">{e.efectividad}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className={`divide-y divide-gray-50 ${vistaMovil ? 'block md:hidden' : 'hidden'}`}>
            {estadisticas.map(e => (
              <div key={e.jugador_id} className={`px-4 py-3 flex items-center gap-3 ${rowBg(e.posicion, e.puntos)}`}>
                <div className="text-2xl w-8 text-center shrink-0">{MEDALLAS[e.posicion] || <span className="text-sm font-bold text-gray-500">{e.posicion}</span>}</div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 truncate">{e.nombre}</p>
                  <p className="text-xs text-gray-500">Mesa {e.mesa || '—'} · {e.jg}G / {e.jp}P / {e.jj}J</p>
                </div>
                <div className="text-right shrink-0">
                  <p className={`text-lg font-bold ${e.puntos > 0 ? 'text-green-600' : e.puntos < 0 ? 'text-red-500' : 'text-gray-600'}`}>{e.puntos}</p>
                  <p className="text-xs text-gray-400">{e.paf} / {e.pec}</p>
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
