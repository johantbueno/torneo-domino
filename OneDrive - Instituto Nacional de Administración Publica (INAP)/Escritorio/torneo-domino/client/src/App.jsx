import React, { useEffect } from 'react'
import { BrowserRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom'
import useTorneoStore from './stores/torneoStore.js'
import Dashboard from './components/Dashboard.jsx'
import Jugadores from './components/Jugadores.jsx'
import CapturaResultados from './components/CapturaResultados.jsx'
import TablaPosiciones from './components/TablaPosiciones.jsx'
import VistaMesas from './components/VistaMesas.jsx'
import NuevoTorneo from './components/NuevoTorneo.jsx'
import Planillas from './components/Planillas.jsx'
import MonitorTV from './components/MonitorTV.jsx'
import Comentarista from './components/Comentarista.jsx'
import Rondas from './components/Rondas.jsx'

function OfflineBanner() {
  const isOnline = useTorneoStore(s => s.isOnline)
  if (isOnline) return null
  return (
    <div className="fixed top-0 left-0 right-0 z-50 bg-red-600 text-white text-center text-sm py-1.5 font-medium">
      ⚡ Sin conexión — modo offline activo
    </div>
  )
}

const NAV_ITEMS = [
  { to: '/', label: 'Inicio', icon: '🏠' },
  { to: '/jugadores', label: 'Jugadores', icon: '👥' },
  { to: '/captura', label: 'Capturar', icon: '📝' },
  { to: '/posiciones', label: 'Posiciones', icon: '📊' },
  { to: '/mesas', label: 'Mesas', icon: '🎲' },
]

const MORE_ITEMS = [
  { to: '/rondas', label: 'Rondas', icon: '🔄' },
  { to: '/planillas', label: 'Planillas', icon: '🖨️' },
  { to: '/monitor', label: 'Monitor TV', icon: '📺' },
  { to: '/comentarista', label: 'IA Comentarista', icon: '🤖' },
]

function NavBar() {
  const torneo = useTorneoStore(s => s.torneo)
  const location = useLocation()
  const [showMore, setShowMore] = React.useState(false)
  if (location.pathname === '/nuevo-torneo' || location.pathname === '/monitor') return null

  return (
    <>
      {/* Header */}
      <header className="bg-gradient-to-r from-blue-800 to-blue-700 text-white px-4 py-3 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🎲</span>
          <div>
            <h1 className="text-base font-bold leading-tight">Torneo Dominó</h1>
            {torneo
              ? <p className="text-blue-200 text-xs">{torneo.nombre} · R{torneo.ronda_actual}/{torneo.rondas_totales}</p>
              : <p className="text-blue-300 text-xs">Sin torneo activo</p>
            }
          </div>
        </div>
        <div className="flex gap-2">
          <NavLink to="/nuevo-torneo" className="text-xs bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-lg font-medium transition">
            + Nuevo
          </NavLink>
        </div>
      </header>

      {/* Bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-40">
        <div className="flex justify-around items-center">
          {NAV_ITEMS.map(({ to, label, icon }) => (
            <NavLink key={to} to={to} end={to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center py-2 px-2 text-xs font-medium transition-colors min-w-0 ${isActive ? 'text-blue-700' : 'text-gray-500'}`
              }>
              <span className="text-xl leading-none mb-0.5">{icon}</span>
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
          {/* More button */}
          <div className="relative">
            <button onClick={() => setShowMore(v => !v)}
              className={`flex flex-col items-center py-2 px-2 text-xs font-medium transition-colors ${showMore ? 'text-blue-700' : 'text-gray-500'}`}>
              <span className="text-xl leading-none mb-0.5">⋯</span>
              <span>Más</span>
            </button>
            {showMore && (
              <div className="absolute bottom-full right-0 mb-1 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden w-44">
                {MORE_ITEMS.map(({ to, label, icon }) => (
                  <NavLink key={to} to={to} onClick={() => setShowMore(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors ${isActive ? 'text-blue-700 bg-blue-50' : 'text-gray-700 hover:bg-gray-50'}`
                    }>
                    <span>{icon}</span>{label}
                  </NavLink>
                ))}
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* Backdrop for more menu */}
      {showMore && <div className="fixed inset-0 z-30" onClick={() => setShowMore(false)} />}
    </>
  )
}

function Layout({ children }) {
  const location = useLocation()
  const noNav = location.pathname === '/nuevo-torneo' || location.pathname === '/monitor'
  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <OfflineBanner />
      <NavBar />
      <main className={`flex-1 overflow-auto ${noNav ? '' : 'pb-20'}`}>
        {children}
      </main>
    </div>
  )
}

function AppInit({ children }) {
  const fetchTorneo = useTorneoStore(s => s.fetchTorneo)
  useEffect(() => { fetchTorneo() }, [fetchTorneo])
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <AppInit>
        <Layout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/jugadores" element={<Jugadores />} />
            <Route path="/captura" element={<CapturaResultados />} />
            <Route path="/posiciones" element={<TablaPosiciones />} />
            <Route path="/mesas" element={<VistaMesas />} />
            <Route path="/rondas" element={<Rondas />} />
            <Route path="/planillas" element={<Planillas />} />
            <Route path="/monitor" element={<MonitorTV />} />
            <Route path="/comentarista" element={<Comentarista />} />
            <Route path="/nuevo-torneo" element={<NuevoTorneo />} />
          </Routes>
        </Layout>
      </AppInit>
    </BrowserRouter>
  )
}
