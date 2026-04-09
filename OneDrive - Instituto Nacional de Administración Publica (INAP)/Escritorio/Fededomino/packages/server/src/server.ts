// ============================================================
// server.ts — Punto de entrada del servidor
// Express + Socket.io + Prisma + JWT
// ============================================================

import express from 'express'
import http from 'http'
import cors from 'cors'
import { Server } from 'socket.io'
import type { ClientToServerEvents, ServerToClientEvents, SocketData } from '@domino/shared'

import { authRouter } from './routes/auth'
import { tablesRouter } from './routes/tables'
import { statsRouter } from './routes/stats'
import { registerLobbyHandlers } from './socket/lobbyHandlers'
import { registerGameHandlers } from './socket/gameHandlers'
import { registerChatHandlers } from './socket/chatHandlers'
import { socketAuthMiddleware } from './middleware/socketAuth'

const PORT = process.env.PORT || 4000
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173'

// ---- Express ------------------------------------------------
const app = express()
app.use(cors({ origin: CLIENT_URL, credentials: true }))
app.use(express.json())

app.use('/api/auth', authRouter)
app.use('/api/tables', tablesRouter)
app.use('/api/stats', statsRouter)

app.get('/api/health', (_, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// ---- HTTP + Socket.io ---------------------------------------
const httpServer = http.createServer(app)

export const io = new Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>(
  httpServer,
  {
    cors: { origin: CLIENT_URL, credentials: true },
    pingTimeout: 20000,
    pingInterval: 10000,
  }
)

// ---- Autenticación en Socket.io (JWT) -----------------------
// El cliente debe enviar: socket = io(URL, { auth: { token: 'jwt...' } })
io.use(socketAuthMiddleware)

// ---- Registrar manejadores de eventos -----------------------
io.on('connection', (socket) => {
  const { userId, username } = socket.data
  console.log(`[Socket] Conectado: ${username} (${userId}) — socket: ${socket.id}`)

  // Unir al canal global de lobby
  socket.join('lobby')

  registerLobbyHandlers(io, socket)
  registerGameHandlers(io, socket)
  registerChatHandlers(io, socket)

  socket.on('disconnect', (reason) => {
    console.log(`[Socket] Desconectado: ${username} — ${reason}`)
  })
})

// ---- Arrancar -----------------------------------------------
httpServer.listen(PORT, () => {
  console.log(`[Server] Servidor corriendo en http://localhost:${PORT}`)
  console.log(`[Server] Socket.io listo — cliente esperado en ${CLIENT_URL}`)
  console.log('[DB] Conectado a Firebase')
})
