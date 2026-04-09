import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'
import { useLobbyStore } from '../stores/lobbyStore'
import { getSocket } from '../services/socket'
import type { Socket } from 'socket.io-client'
import type { TableConfig, ServerToClientEvents, ClientToServerEvents } from '@domino/shared'

export const LobbyPage: React.FC = () => {
  const navigate = useNavigate()
  const { user, token, signOut } = useAuthStore()
  const { tables, users, messages, sendMessage } = useLobbyStore()
  const socketRef = React.useRef<Socket<ServerToClientEvents, ClientToServerEvents> | null>(null)

  const [chatInput, setChatInput] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [tableConfig, setTableConfig] = useState<TableConfig>({
    maxPlayers: 4,
    pointsToWin: 100,
    rotatingHand: true,
    isPrivate: false,
    password: '',
  })

  useEffect(() => {
    if (!user) {
      navigate('/login')
      return
    }

    if (token) {
      socketRef.current = getSocket(token)
    }
  }, [user, token, navigate])

  const handleLogout = async () => {
    await signOut()
    navigate('/login')
  }

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault()
    if (chatInput.trim()) {
      sendMessage(chatInput)
      setChatInput('')
    }
  }

  const handleCreateTable = () => {
    socketRef.current?.emit('table:create', tableConfig, (tableId: string) => {
      navigate(`/game/${tableId}`)
    })
  }

  const handleJoinTable = (tableId: string) => {
    socketRef.current?.emit('table:join', tableId, tableConfig.password, (success: boolean) => {
      if (success) {
        navigate(`/game/${tableId}`)
      } else {
        alert('No se pudo unir a la mesa')
      }
    })
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black">
      {/* Header */}
      <header className="bg-red-900 border-b border-red-800 p-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <h1 className="text-xl md:text-2xl font-bold text-white">FEDEDOMINO</h1>
          <div className="flex items-center gap-4">
            <span className="text-sm md:text-base text-gray-300">
              {user?.displayName || user?.email}
            </span>
            <button
              onClick={handleLogout}
              className="text-sm bg-red-700 hover:bg-red-800 text-white px-3 py-1 rounded transition"
            >
              Salir
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto p-4">
        {/* Tabs / Menu */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="md:col-span-2">
            {/* Tables section */}
            <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-white">Mesas Activas</h2>
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded transition"
                >
                  + Crear Mesa
                </button>
              </div>

              {/* Tables grid - responsive */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-96 overflow-y-auto">
                {tables && tables.length > 0 ? (
                  tables.map((table) => (
                    <div
                      key={table.id}
                      className="bg-gray-700 rounded p-3 border border-gray-600 hover:border-red-500 cursor-pointer transition"
                      onClick={() => handleJoinTable(table.id)}
                    >
                      <div className="text-sm font-bold text-red-400 mb-2">
                        Mesa {table.id.substring(0, 4)}
                      </div>
                      <div className="text-xs text-gray-300 space-y-1">
                        <div>
                          Jugadores: {table.players?.length || 0}/{table.config?.maxPlayers || 4}
                        </div>
                        <div>Puntos: {table.config?.pointsToWin || 100}</div>
                        <div className="text-yellow-400 font-semibold">
                          {table.status === 'waiting' ? '🟢 Esperando' : '🔴 Jugando'}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="col-span-full text-center text-gray-400 py-6">
                    No hay mesas activas. Crea una para empezar.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar - Users online */}
          <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <h3 className="text-lg font-bold text-white mb-3">
              Usuarios Online ({users?.length || 0})
            </h3>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {users && users.length > 0 ? (
                users.map((u) => (
                  <div key={u.userId} className="text-sm text-gray-300 flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    {u.username}
                  </div>
                ))
              ) : (
                <div className="text-xs text-gray-500">Sin usuarios</div>
              )}
            </div>
          </div>
        </div>

        {/* Chat */}
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <h3 className="text-lg font-bold text-white mb-3">Chat Global</h3>
          <div className="bg-gray-900 rounded p-3 h-32 md:h-40 overflow-y-auto mb-3 border border-gray-700">
            {messages && messages.length > 0 ? (
              messages.map((msg, idx) => (
                <div key={idx} className="text-xs text-gray-300 mb-1">
                  <span className="text-red-400 font-semibold">{msg.username}:</span> {msg.text}
                </div>
              ))
            ) : (
              <div className="text-xs text-gray-500">Sin mensajes</div>
            )}
          </div>
          <form onSubmit={handleSendMessage} className="flex gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              className="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white text-sm placeholder-gray-500 focus:outline-none focus:border-red-500"
              placeholder="Escribe un mensaje..."
            />
            <button
              type="submit"
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded transition text-sm"
            >
              Enviar
            </button>
          </form>
        </div>
      </div>

      {/* Create Table Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 rounded-lg p-6 max-w-sm w-full border border-gray-700">
            <h2 className="text-2xl font-bold text-white mb-4">Crear Mesa</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-gray-300 text-sm mb-2">Jugadores</label>
                <select
                  value={tableConfig.maxPlayers}
                  onChange={(e) =>
                    setTableConfig({ ...tableConfig, maxPlayers: parseInt(e.target.value) as 2 | 4 })
                  }
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white text-sm"
                >
                  <option value="2">2 Jugadores</option>
                  <option value="4">4 Jugadores</option>
                </select>
              </div>

              <div>
                <label className="block text-gray-300 text-sm mb-2">Puntos a Ganar</label>
                <select
                  value={tableConfig.pointsToWin}
                  onChange={(e) =>
                    setTableConfig({ ...tableConfig, pointsToWin: parseInt(e.target.value) as 100 | 150 | 200 })
                  }
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white text-sm"
                >
                  <option value="100">100 puntos</option>
                  <option value="150">150 puntos</option>
                  <option value="200">200 puntos</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="private"
                  checked={tableConfig.isPrivate}
                  onChange={(e) =>
                    setTableConfig({ ...tableConfig, isPrivate: e.target.checked })
                  }
                  className="w-4 h-4"
                />
                <label htmlFor="private" className="text-gray-300 text-sm">
                  Privada
                </label>
              </div>

              {tableConfig.isPrivate && (
                <div>
                  <label className="block text-gray-300 text-sm mb-2">Contraseña</label>
                  <input
                    type="password"
                    value={tableConfig.password}
                    onChange={(e) =>
                      setTableConfig({ ...tableConfig, password: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white text-sm"
                  />
                </div>
              )}
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleCreateTable}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-2 rounded transition"
              >
                Crear
              </button>
              <button
                onClick={() => setShowCreateModal(false)}
                className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 rounded transition"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default LobbyPage
