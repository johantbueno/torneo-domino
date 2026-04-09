import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'

export const LoginPage: React.FC = () => {
  const navigate = useNavigate()
  const { signInWithGoogle } = useAuthStore()

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleGoogleAuth = async () => {
    setError('')
    setLoading(true)

    try {
      await signInWithGoogle()
      navigate('/lobby')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al iniciar sesión con Google')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-900 via-gray-900 to-black flex items-center justify-center p-4 relative overflow-hidden">
      {/* Decorative domino background */}
      <div className="absolute inset-0 opacity-5">
        <div className="text-9xl font-bold text-white transform -rotate-45">🀄 🀄 🀄</div>
      </div>

      {/* Main content */}
      <div className="relative z-10 w-full max-w-sm">
        {/* Logo - BIG */}
        <div className="text-center mb-12">
          <h1 className="text-5xl md:text-6xl font-bold text-red-500 mb-2">
            FEDEDOMINO
          </h1>
          <p className="text-lg md:text-xl text-gray-400">
            Juega Dominó Online
          </p>
          <p className="text-sm text-gray-500 mt-2">
            Gratis • Multijugador • En Vivo
          </p>
        </div>

        {/* Card */}
        <div className="bg-gray-800 rounded-2xl shadow-2xl p-8 border border-gray-700">
          <h2 className="text-2xl font-bold text-center text-white mb-2">
            Ingresa Rápido
          </h2>
          <p className="text-center text-gray-400 text-sm mb-8">
            Elige tu forma preferida
          </p>

          {error && (
            <div className="mb-6 p-4 bg-red-900 border border-red-700 rounded-lg text-red-200 text-sm">
              {error}
            </div>
          )}

          {/* Social login buttons - MAIN FOCUS */}
          <div className="space-y-3">
            {/* Google */}
            <button
              onClick={handleGoogleAuth}
              disabled={loading}
              className="w-full bg-white hover:bg-gray-100 disabled:bg-gray-300 text-gray-900 font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-3 transition duration-200 text-lg"
            >
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="1"></circle>
              </svg>
              <span>{loading ? 'Cargando...' : 'Continuar con Google'}</span>
            </button>

            {/* Facebook - Placeholder */}
            <button
              disabled
              className="w-full bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-3 transition duration-200 text-lg"
              title="Próximamente"
            >
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
              </svg>
              <span>Facebook (Próximos)</span>
            </button>

            {/* Apple - Placeholder */}
            <button
              disabled
              className="w-full bg-gray-900 hover:bg-black disabled:opacity-50 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-3 transition duration-200 text-lg border border-gray-700"
              title="Próximamente"
            >
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.61-2.53 3.44l-.05-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
              </svg>
              <span>Apple (Próximos)</span>
            </button>
          </div>

          {/* Bottom text */}
          <div className="mt-8 p-4 bg-gray-700 rounded-lg text-center">
            <p className="text-gray-300 text-sm">
              ✅ Acceso instantáneo • Sin contraseña • 100% seguro
            </p>
          </div>

          {/* Legal */}
          <p className="text-center text-gray-500 text-xs mt-6">
            Al continuar, aceptas nuestros{' '}
            <a href="#" className="text-red-500 hover:underline">
              Términos de Servicio
            </a>{' '}
            y{' '}
            <a href="#" className="text-red-500 hover:underline">
              Privacidad
            </a>
          </p>
        </div>

        {/* Features highlight - mobile friendly */}
        <div className="mt-8 grid grid-cols-3 gap-3 text-center text-xs">
          <div className="text-gray-400">
            <div className="text-2xl mb-1">🎮</div>
            <div>Multijugador</div>
          </div>
          <div className="text-gray-400">
            <div className="text-2xl mb-1">⚡</div>
            <div>En Vivo</div>
          </div>
          <div className="text-gray-400">
            <div className="text-2xl mb-1">🏆</div>
            <div>Torneos</div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LoginPage
