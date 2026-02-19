import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useTorneoStore from '../stores/torneoStore.js'
import { estadisticasApi, exportApi } from '../services/api.js'
import axios from 'axios'

function StatCard({ icon, label, value, color = 'blue' }) {
  const colors = {
    blue: 'bg-blue-50 border-blue-100 text-blue-700',
    green: 'bg-green-50 border-green-100 text-green-700',
    yellow: 'bg-yellow-50 border-yellow-100 text-yellow-700',
    purple: 'bg-purple-50 border-purple-100 text-purple-700',
  }
  return (
    <div className={`card border p-4 ${colors[color]}`}>
      <div className="text-2xl mb-1">{icon}</div>
      <div className="text-2xl font-bold">{value ?? '—'}</div>
      <div className="text-xs font-medium opacity-70 mt-0.5">{label}</div>
    </div>
  )
}

export default function Dashboard() {
  const navigate = useNavigate()
  const { torneo, fetchTorneo, avanzarRonda } = useTorneoStore()
  const [resumen, setResumen] = useState(null)
  const [lider, setLider] = useState(null)
  const [exporting, setExporting] = useState(false)
  const [appUrl, setAppUrl] = useState('')
  const [showQr, setShowQr] = useState(false)

  useEffect(() => {
    fetchTorneo()
    axios.get('/api/qr-info').then(r => setAppUrl(r.data?.url || '')).catch(() => {})
  }, [])

  useEffect(() => {
    if (!torneo) return
    estadisticasApi.getResumen(torneo.id).then(r => setResumen(r.data)).catch(() => {})
    estadisticasApi.getTabla(torneo.id).then(r => {
      if (r.data?.length) setLider(r.data[0])
    }).catch(() => {})
  }, [torneo])

  const handleExportar = async () => {
    if (!torneo) return
    setExporting(true)
    try {
      const res = await exportApi.exportar(torneo.id)
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `torneo-${torneo.nombre.replace(/\s+/g, '-')}.json`
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      alert('Error al exportar: ' + e.message)
    } finally {
      setExporting(false)
    }
  }

  if (!torneo) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-6 text-center">
        <div className="text-7xl mb-4">🎲</div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Sin torneo activo</h2>
        <p className="text-gray-500 mb-6">Crea un nuevo torneo para comenzar</p>
        <button className="btn-primary btn-lg" onClick={() => navigate('/nuevo-torneo')}>
          Crear Torneo
        </button>
      </div>
    )
  }

  return (
    <div className="p-4 space-y-4 max-w-2xl mx-auto">
      {/* Torneo info */}
      <div className="card p-4 bg-gradient-to-r from-blue-700 to-blue-800 text-white">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-blue-200 text-xs font-medium uppercase tracking-wide">Torneo Activo</p>
            <h2 className="text-xl font-bold mt-0.5">{torneo.nombre}</h2>
            <p className="text-blue-200 text-sm">{new Date(torneo.fecha + 'T12:00:00').toLocaleDateString('es-DO', { dateStyle: 'long' })}</p>
          </div>
          <div className="text-right">
            <div className="bg-white/20 rounded-lg px-3 py-2 text-center">
              <div className="text-2xl font-bold">{torneo.ronda_actual}</div>
              <div className="text-blue-200 text-xs">de {torneo.rondas_totales}</div>
            </div>
            <p className="text-blue-200 text-xs mt-1">Ronda actual</p>
          </div>
        </div>

        {torneo.ronda_actual < torneo.rondas_totales && (
          <button onClick={avanzarRonda}
            className="mt-3 w-full bg-white/20 hover:bg-white/30 text-white text-sm font-medium py-2 rounded-lg transition">
            Avanzar a Ronda {torneo.ronda_actual + 1} →
          </button>
        )}
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard icon="👥" label="Jugadores" value={resumen?.total_jugadores} color="blue" />
        <StatCard icon="🎲" label="Partidas" value={resumen?.total_partidas} color="green" />
        <StatCard icon="🔄" label="Rondas Jugadas" value={resumen?.rondas_jugadas} color="yellow" />
        <StatCard icon="🏓" label="Mesas Activas" value={resumen?.mesas_activas} color="purple" />
      </div>

      {/* QR Code */}
      {appUrl && (
        <div className="card p-4">
          <button
            onClick={() => setShowQr(v => !v)}
            className="w-full flex items-center justify-between"
          >
            <div className="flex items-center gap-2">
              <span className="text-xl">📱</span>
              <div className="text-left">
                <p className="font-semibold text-gray-800 text-sm">Acceso móvil</p>
                <p className="text-xs text-gray-500">{appUrl}</p>
              </div>
            </div>
            <span className="text-gray-400">{showQr ? '▲' : '▼'}</span>
          </button>
          {showQr && (
            <div className="mt-3 flex flex-col items-center gap-2">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(appUrl)}&size=160x160&bgcolor=ffffff&color=1d4ed8`}
                alt="QR de acceso"
                className="rounded-xl border-4 border-blue-100"
                width={160}
                height={160}
              />
              <p className="text-xs text-gray-500 text-center">Escanea para abrir la app en tu celular</p>
            </div>
          )}
        </div>
      )}

      {/* Líder */}
      {lider && (
        <div className="card p-4 border-l-4 border-yellow-400">
          <p className="text-xs text-gray-500 font-medium uppercase tracking-wide mb-1">🏆 Líder actual</p>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-bold text-gray-900">{lider.nombre}</p>
              <p className="text-sm text-gray-500">Mesa {lider.mesa || '—'}</p>
            </div>
            <div className="text-right">
              <p className="text-lg font-bold text-blue-700">{lider.puntos} pts</p>
              <p className="text-xs text-gray-500">{lider.jg}G / {lider.jp}P</p>
            </div>
          </div>
        </div>
      )}

      {/* Acciones rápidas */}
      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-gray-600 uppercase tracking-wide px-1">Acciones rápidas</h3>
        <div className="grid grid-cols-1 gap-2">
          {[
            { icon: '📝', label: 'Capturar Resultado', desc: 'Ingresar puntos de una partida', path: '/captura', color: 'bg-green-600 hover:bg-green-700' },
            { icon: '📊', label: 'Tabla de Posiciones', desc: 'Ver clasificación actualizada', path: '/posiciones', color: 'bg-blue-700 hover:bg-blue-800' },
            { icon: '👥', label: 'Gestionar Jugadores', desc: 'Agregar, editar o importar', path: '/jugadores', color: 'bg-purple-600 hover:bg-purple-700' },
            { icon: '🎲', label: 'Vista de Mesas', desc: 'Estado de cada mesa', path: '/mesas', color: 'bg-orange-500 hover:bg-orange-600' },
          ].map(({ icon, label, desc, path, color }) => (
            <button key={path} onClick={() => navigate(path)}
              className={`${color} text-white rounded-xl p-4 flex items-center gap-4 text-left transition-all active:scale-98`}>
              <span className="text-3xl">{icon}</span>
              <div>
                <p className="font-bold">{label}</p>
                <p className="text-sm opacity-80">{desc}</p>
              </div>
              <span className="ml-auto text-xl opacity-70">›</span>
            </button>
          ))}
        </div>
      </div>

      {/* Exportar */}
      <div className="card p-4">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">Herramientas</h3>
        <div className="flex gap-2">
          <button onClick={handleExportar} disabled={exporting}
            className="btn-ghost flex-1 text-sm">
            {exporting ? '⏳ Exportando...' : '📥 Exportar datos JSON'}
          </button>
          <button onClick={() => navigate('/nuevo-torneo')} className="btn-ghost text-sm">
            ➕ Nuevo torneo
          </button>
        </div>
      </div>

      <div className="h-2" /> {/* Bottom spacing */}
    </div>
  )
}
