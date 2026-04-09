// ============================================================
// socket.ts — Singleton de Socket.io con token de Firebase Auth
// ============================================================
import { io, Socket } from 'socket.io-client'
import type { ClientToServerEvents, ServerToClientEvents } from '@domino/shared'

let socket: Socket<ServerToClientEvents, ClientToServerEvents> | null = null

export function getSocket(token: string): Socket<ServerToClientEvents, ClientToServerEvents> {
  if (!socket || !socket.connected) {
    socket = io(import.meta.env.VITE_SERVER_URL || 'http://localhost:4000', {
      auth: { token },
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 5,
    })
  }
  return socket
}

export function disconnectSocket() {
  socket?.disconnect()
  socket = null
}
