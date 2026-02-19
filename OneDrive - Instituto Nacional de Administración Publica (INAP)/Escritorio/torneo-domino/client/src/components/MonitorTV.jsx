import React, { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import useTorneoStore from '../stores/torneoStore.js'
import { estadisticasApi, partidasApi } from '../services/api.js'

const MEDALLAS = { 1: '🥇', 2: '🥈', 3: '🥉' }

function MesaCard({ mesa, partida, jugadores }) {
  const jugadoresMesa = jugadores.filter(j => j.mesa === mesa)
  const completada = !!partida

  return (
    <div className={`rounded-2xl border-2 p-4 flex flex-col gap-2 transition-all duration-500
      ${completada ? 'border-green-400 bg-green-900/30' : 'border-blue-400 bg-blue-900/30'}`}>
      <div className="flex justify-between items-center">
        <span className="text-white font-black text-2xl">Mesa {mesa}</span>
        <span className={`text-sm font-bold px-3 py-1 rounded-full ${completada ? 'bg-green-500 text-white' : 'bg-blue-500 text-white animate-pulse'}`}>
          {completada ? '✅ Completada' : '🎲 En juego'}
        </span>
      </div>
      <div className="space-y-2">
        {jugadoresMesa.map((j, idx) => {
          const puntos = partida
            ? (j.id === partida.jugador1_id ? partida.puntos1 : j.id === partida.jugador2_id ? partida.puntos2 : null)
            : null
          const gano = puntos !== null && partida && (
            (j.id === partida.jugador1_id && partida.puntos1 > partida.puntos2) ||
            (j.id === partida.jugador2_id && partida.puntos2 > partida.puntos1)
          )
          return (
            <div key={j.id} className={`flex items-center justify-between rounded-xl px-3 py-2
              ${gano ? 'bg-yellow-400/20 border border-yellow-400' : 'bg-white/10'}`}>
              <div className="flex items-center gap-2">
                {gano && <span className="text-yellow-400 text-lg">🏆</span>}
                <span className={`font-bold text-base ${gano ? 'text-yellow-300' : 'text-white'}`}>{j.nombre}</span>
              </div>
              {puntos !== null && (
                <span className={`font-black text-xl ${gano ? 'text-yellow-300' : 'text-gray-300'}`}>{puntos}</span>
              )}
            </div>
          )
        })}
        {jugadoresMesa.length < 2 && (
          <div className="text-gray-500 text-sm text-center py-2">Sin jugadores</div>
        )}
      </div>
    </div>
  )
}

export default function MonitorTV() {
  const navigate = useNavigate()
  const { torneo, jugadores, fetchJugadores } = useTorneoStore()
  const [estadisticas, setEstadisticas] = useState([])
  const [partidas, setPartidas] = useState([])
  const [ronda, setRonda] = useState(null)
  const [tick, setTick] = useState(0)

  const cargar = useCallback(async () => {
    if (!torneo) return
    try {
      const [eRes, pRes] = await Promise.all([
        estadisticasApi.getTabla(torneo.id),
        partidasApi.getAll(torneo.id, torneo.ronda_actual)
      ])
      setEstadisticas(eRes.data || [])
      setPartidas(pRes.data || [])
    } catch {}
  }, [torneo])

  useEffect(() => {
    if (torneo) { fetchJugadores(); setRonda(torneo.ronda_actual); cargar() }
  }, [torneo])

  // Auto-refresh every 10s
  useEffect(() => {
    const t = setInterval(() => { cargar(); setTick(v => v + 1) }, 10000)
    return () => clearInterval(t)
  }, [cargar])

  const mesasUnicas = [...new Set(jugadores.filter(j => j.mesa).map(j => j.mesa))].sort((a, b) => {
    const n = parseInt(a) - parseInt(b)
    return n !== 0 ? n : a.localeCompare(b)
  })

  const getPartida = mesa => partidas.find(p => p.mesa === mesa)
  const top5 = estadisticas.slice(0, 5)

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-950 to-gray-900 text-white overflow-auto">
      {/* Header */}
      <header className="bg-black/40 backdrop-blur-sm border-b border-white/10 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="text-4xl">🎲</span>
          <div>
            <h1 className="text-2xl font-black tracking-wide">{torneo?.nombre || 'TORNEO DOMINÓ'}</h1>
            <p className="text-blue-300 text-sm">{torneo?.fecha} · Ronda {torneo?.ronda_actual}/{torneo?.rondas_totales}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-xs text-gray-400">Actualización</div>
            <div className="text-green-400 text-sm font-mono animate-pulse">● LIVE</div>
          </div>
          <button onClick={() => navigate('/')}
            className="bg-white/10 hover:bg-white/20 px-4 py-2 rounded-lg text-sm transition">
            ← App
          </button>
        </div>
      </header>

      <div className="p-6 grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Mesas — left 2/3 */}
        <div className="xl:col-span-2">
          <h2 className="text-lg font-bold text-blue-300 mb-3 uppercase tracking-widest">
            🎲 Mesas — Ronda {torneo?.ronda_actual}
          </h2>
          {mesasUnicas.length === 0 ? (
            <div className="text-center text-gray-500 py-20 text-lg">No hay mesas asignadas</div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
              {mesasUnicas.map(mesa => (
                <MesaCard key={mesa} mesa={mesa} partida={getPartida(mesa)} jugadores={jugadores} />
              ))}
            </div>
          )}
        </div>

        {/* Standings — right 1/3 */}
        <div>
          <h2 className="text-lg font-bold text-yellow-300 mb-3 uppercase tracking-widest">
            🏆 Clasificación
          </h2>
          <div className="space-y-2">
            {top5.map(e => (
              <div key={e.jugador_id}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 transition-all
                  ${e.posicion === 1 ? 'bg-yellow-500/20 border border-yellow-400' :
                    e.posicion === 2 ? 'bg-gray-400/20 border border-gray-400' :
                    e.posicion === 3 ? 'bg-orange-700/20 border border-orange-600' : 'bg-white/5 border border-white/10'}`}>
                <span className="text-2xl w-8 text-center">{MEDALLAS[e.posicion] || e.posicion}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-bold truncate text-sm">{e.nombre}</p>
                  <p className="text-xs text-gray-400">Mesa {e.mesa || '—'} · {e.jg}G/{e.jp}P</p>
                </div>
                <div className="text-right">
                  <p className={`font-black text-lg ${e.puntos > 0 ? 'text-green-400' : e.puntos < 0 ? 'text-red-400' : 'text-white'}`}>
                    {e.puntos}
                  </p>
                  <p className="text-xs text-gray-500">pts</p>
                </div>
              </div>
            ))}
            {estadisticas.length > 5 && (
              <div className="text-center text-gray-500 text-xs pt-2">
                +{estadisticas.length - 5} jugadores más
              </div>
            )}
          </div>

          {/* Stats */}
          <div className="mt-6 grid grid-cols-2 gap-3">
            {[
              { label: 'Jugadores', value: jugadores.length, icon: '👥' },
              { label: 'Mesas activas', value: mesasUnicas.length, icon: '🎲' },
              { label: 'Completadas', value: partidas.length, icon: '✅' },
              { label: 'Pendientes', value: Math.max(0, mesasUnicas.length - partidas.length), icon: '⏳' },
            ].map(s => (
              <div key={s.label} className="bg-white/5 rounded-xl p-3 text-center">
                <div className="text-2xl mb-1">{s.icon}</div>
                <div className="text-2xl font-black text-white">{s.value}</div>
                <div className="text-xs text-gray-400">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Full table scroll */}
          {estadisticas.length > 5 && (
            <div className="mt-4">
              <h3 className="text-sm font-bold text-gray-400 mb-2 uppercase tracking-wider">Tabla completa</h3>
              <div className="max-h-64 overflow-y-auto space-y-1">
                {estadisticas.slice(5).map(e => (
                  <div key={e.jugador_id} className="flex items-center gap-2 px-3 py-2 bg-white/5 rounded-lg text-sm">
                    <span className="text-gray-500 w-6 text-center font-mono">{e.posicion}</span>
                    <span className="flex-1 truncate text-gray-300">{e.nombre}</span>
                    <span className={`font-bold ${e.puntos >= 0 ? 'text-green-400' : 'text-red-400'}`}>{e.puntos}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer ticker */}
      <div className="fixed bottom-0 left-0 right-0 bg-blue-900/80 backdrop-blur-sm border-t border-blue-700 py-2 px-4">
        <div className="flex items-center gap-4 text-sm overflow-hidden">
          <span className="text-blue-300 font-bold shrink-0">📡 EN VIVO</span>
          <div className="flex gap-8 animate-marquee-slow whitespace-nowrap">
            {estadisticas.slice(0, 10).map(e => (
              <span key={e.jugador_id} className="text-white">
                {e.posicion}. {e.nombre} — <span className={e.puntos >= 0 ? 'text-green-400' : 'text-red-400'}>{e.puntos} pts</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
