import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'
import { getSocket } from '../services/socket'
import DominoTile from '../components/DominoTile'
import type { ChatMessage, PublicGameState, Tile } from '@domino/shared'

export const GamePage: React.FC = () => {
  const { tableId } = useParams<{ tableId: string }>()
  const navigate = useNavigate()
  const { user, token } = useAuthStore()

  const [gameState, setGameState] = useState<PublicGameState | null>(null)
  const [myHand, setMyHand] = useState<Tile[]>([])
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])

  const [selectedTile, setSelectedTile] = useState<number | null>(null)
  const [chatInput, setChatInput] = useState('')
  const socketRef = React.useRef<ReturnType<typeof getSocket> | null>(null)

  useEffect(() => {
    if (!user || !tableId || !token) {
      navigate('/lobby')
      return
    }

    const socket = getSocket(token)
    socketRef.current = socket

    // Listen for game state updates
    socket.on('game:state', (state: PublicGameState) => {
      setGameState(state)
    })

    socket.on('game:your-tiles', (tiles: Tile[]) => {
      setMyHand(tiles)
    })

    socket.on('chat:message', (msg: ChatMessage) => {
      setChatMessages((prev) => [...prev.slice(-99), msg])
    })

    return () => {
      socket.off('game:state')
      socket.off('game:your-tiles')
      socket.off('chat:message')
    }
  }, [user, token, tableId, navigate])

  const handlePlayTile = (tileIndex: number) => {
    if (selectedTile === tileIndex) {
      setSelectedTile(null)
      return
    }

    const tile = myHand[tileIndex]
    if (!tile) return

    socketRef.current?.emit('game:move', {
      type: 'place',
      tile,
      side: 'right', // default, puede ajustarse después
    }, (ok: boolean) => {
      if (ok) setSelectedTile(null)
    })
  }

  const handlePass = () => {
    socketRef.current?.emit('game:move', {
      type: 'pass',
    }, (ok: boolean) => {
      if (!ok) console.error('Could not pass')
    })
  }

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault()
    if (chatInput.trim()) {
      socketRef.current?.emit('chat:message', chatInput, 'table')
      setChatInput('')
    }
  }

  const handleLeaveTable = () => {
    socketRef.current?.emit('table:leave')
    navigate('/lobby')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black p-4">
      {/* Header */}
      <div className="max-w-7xl mx-auto mb-4">
        <div className="flex justify-between items-center bg-red-900 p-3 rounded border border-red-800">
          <h1 className="text-lg md:text-xl font-bold text-white">Mesa #{tableId?.substring(0, 4)}</h1>
          <button
            onClick={handleLeaveTable}
            className="bg-red-700 hover:bg-red-800 text-white text-sm px-3 py-1 rounded transition"
          >
            Salir
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Main game board - center */}
        <div className="lg:col-span-2">
          {/* Game board */}
          <div className="bg-gray-800 rounded-lg p-6 border border-gray-700 min-h-96 flex flex-col items-center justify-center">
            {!gameState ? (
              <div className="text-center">
                <div className="text-2xl font-bold text-white mb-4">Cargando juego...</div>
              </div>
            ) : (
              gameState.status === 'playing' ? (
              <div className="w-full">
                {/* Current player indicator */}
                <div className="text-center mb-4 p-2 bg-gray-700 rounded">
                  <span className="text-red-400 font-bold">
                    Turno de: {gameState.players.find((p) => p.userId === gameState.currentTurn)?.username || '...'}
                  </span>
                </div>

                {/* Board tiles - horizontal layout */}
                <div className="flex justify-center overflow-x-auto gap-2 mb-6 min-h-24 items-center">
                  {gameState.board && gameState.board.length > 0 ? (
                    gameState.board.map((placedTile, idx) => (
                      <div key={idx} className="flex-shrink-0">
                        <DominoTile
                          top={placedTile.tile.left}
                          bottom={placedTile.tile.right}
                          size="medium"
                        />
                      </div>
                    ))
                  ) : (
                    <div className="text-gray-400">El tablero está vacío</div>
                  )}
                </div>

                {/* My hand */}
                <div className="bg-gray-700 p-4 rounded">
                  <h3 className="text-white font-bold mb-3">Mis fichas ({myHand.length})</h3>
                  <div className="flex justify-center gap-2 flex-wrap">
                    {myHand.map((tile, idx) => (
                      <div key={tile.id} onClick={() => handlePlayTile(idx)} className="cursor-pointer">
                        <DominoTile
                          top={tile.left}
                          bottom={tile.right}
                          size="large"
                          isSelected={selectedTile === idx}
                          onClick={() => handlePlayTile(idx)}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action buttons */}
                {gameState.currentTurn === user?.uid && (
                  <div className="flex gap-2 mt-4">
                    <button
                      onClick={handlePass}
                      className="flex-1 bg-yellow-600 hover:bg-yellow-700 text-white font-bold py-2 px-4 rounded transition"
                    >
                      Pasar
                    </button>
                  </div>
                )}
              </div>
              ) : (
              <div className="text-center">
                <div className="text-2xl font-bold text-white">Juego finalizado</div>
              </div>
              )
            )}
          </div>
        </div>

        {/* Sidebar - players + chat */}
        <div className="space-y-4">
          {/* Players scores */}
          {gameState && (
            <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
              <h3 className="text-white font-bold mb-3">Puntuación</h3>
              <div className="space-y-2">
                {gameState.players.map((player) => (
                  <div
                    key={player.userId}
                    className={`p-2 rounded text-sm ${
                      player.userId === gameState.currentTurn
                        ? 'bg-red-900 border border-red-700'
                        : 'bg-gray-700'
                    }`}
                  >
                    <div className="text-white font-semibold">{player.username}</div>
                    <div className="text-gray-300 text-xs">Fichas: {player.tileCount}</div>
                    <div className="text-yellow-400 font-bold">
                      {gameState.scores[player.userId] || 0} pts
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Chat */}
          <div className="bg-gray-800 rounded-lg p-4 border border-gray-700 flex flex-col h-64">
            <h3 className="text-white font-bold mb-3">Chat</h3>
            <div className="flex-1 overflow-y-auto bg-gray-900 rounded p-2 mb-3 border border-gray-700">
              {chatMessages.length > 0 ? (
                chatMessages.map((msg, idx) => (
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
                className="flex-1 px-2 py-1 bg-gray-700 border border-gray-600 rounded text-white text-xs placeholder-gray-500 focus:outline-none focus:border-red-500"
                placeholder="Mensaje..."
              />
              <button
                type="submit"
                className="bg-red-600 hover:bg-red-700 text-white px-2 py-1 rounded transition text-xs"
              >
                +
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}

export default GamePage
