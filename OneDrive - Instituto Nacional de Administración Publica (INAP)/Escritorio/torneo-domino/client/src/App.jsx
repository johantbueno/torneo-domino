import React, { useEffect } from 'react'
import { BrowserRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom'
import useTorneoStore from './stores/torneoStore.js'
import Dashboard from './components/Dashboard.jsx'
import Jugadores from './components/Jugadores.jsx'
import CapturaResultados from './components/CapturaResultados.jsx'
import TablaPosiciones from './components/TablaPosiciones.jsx'
import VistaMesas from './components/VistaMesas.jsx'
import NuevoTorneo from './components/NuevoTorneo.jsx'

function OfflineBanner() {
  const isOnline = useTorneoStore(s => s.isOnline)
  if (isOnline) return null
  return (
    <div className="fixed top-0 left-0 right-0 z-50 bg-red-600 text-white text-center text-sm py-1.5 font-medium">
      Sin conexión — modo offline activo
    </div>
  )
}

function NavBar() {
  const torneo = useTorneoStore(s => s.torneo)
  const location = useLocation()
  if (location.pathname === '/nuevo-torneo') return null

  const navItems = [
    { to: '/', label: 'Inicio', icon: '🏠' },
    { to: '/jugadores', label: 'Jugadores', icon: '👥' },
    { to: '/captura', label: 'Capturar', icon: '📝' },
    { to: '/posiciones', label: 'Posiciones', icon: '📊' },
    { to: '/mesas', label: 'Mesas', icon: '🎲' },
  ]

  return (
    <>
      {/* Header */}
      <header className="bg-blue-700 text-white px-4 py-3 flex items-center justify-between shadow-md">
        <div>
          <h1 className="text-lg font-bold leading-tight">🏆 Torneo Dominó</h1>
          {torneo && <p className="text-blue-200 text-xs">{torneo.nombre} · Ronda {torneo.ronda_actual}/{torneo.rondas_totales}</p>}
        </div>
        <NavLink to="/nuevo-torneo" className="text-xs bg-blue-600 hover:bg-blue-500 px-3 py-1.5 rounded-lg font-medium transition">
          + Nuevo
        </NavLink>
      </header>

      {/* Bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex justify-around z-40 safe-area-inset-bottom">
        {navItems.map(({ to, label, icon }) => (
          <NavLink key={to} to={to} end={to === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center py-2 px-3 text-xs font-medium transition-colors ${isActive ? 'text-blue-700' : 'text-gray-500 hover:text-gray-700'}`
            }>
            <span className="text-xl leading-none mb-0.5">{icon}</span>
            {label}
          </NavLink>
        ))}
      </nav>
    </>
  )
}

function Layout({ children }) {
  const location = useLocation()
  const isNewTorneo = location.pathname === '/nuevo-torneo'
  return (
    <div className="flex flex-col min-h-screen">
      <OfflineBanner />
      <NavBar />
      <main className={`flex-1 overflow-auto ${isNewTorneo ? 'pt-0' : 'pt-0 pb-20'}`}>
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
            <Route path="/nuevo-torneo" element={<NuevoTorneo />} />
          </Routes>
        </Layout>
      </AppInit>
    </BrowserRouter>
  )
}
