import { Server, Socket } from 'socket.io'
import { v4 as uuidv4 } from 'uuid'
import type { ClientToServerEvents, ServerToClientEvents, SocketData, TableInfo, TableConfig } from '@domino/shared'
import { tableStore } from './tableStore'

type IO = Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>
type Sock = Socket<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>

export function registerLobbyHandlers(io: IO, socket: Sock) {
  const { userId, username } = socket.data

  // Al conectar, enviar lista de mesas y usuarios conectados
  socket.emit('lobby:tables', tableStore.getAllTableInfos())
  const connectedUsers = Array.from(io.sockets.sockets.values()).map((s) => ({
    userId: s.data.userId,
    username: s.data.username,
  }))
  io.to('lobby').emit('lobby:users', connectedUsers)

  // ---- Crear mesa -------------------------------------------
  socket.on('table:create', (config: TableConfig, callback) => {
    try {
      const tableId = uuidv4()

      const tableInfo: TableInfo = {
        id: tableId,
        name: `Mesa de ${username}`,
        config: { ...config, password: undefined },
        status: 'waiting',
        players: [],
        spectatorCount: 0,
        createdAt: new Date().toISOString(),
      }

      tableStore.add({ info: tableInfo, engine: null, socketMap: new Map(), password: config.password })

      // Notificar lobby
      io.to('lobby').emit('table:updated', tableInfo)
      io.to('lobby').emit('lobby:tables', tableStore.getAllTableInfos())

      callback(tableId)
    } catch {
      socket.emit('error', 'No se pudo crear la mesa')
    }
  })

  // ---- Unirse a mesa ----------------------------------------
  socket.on('table:join', (tableId, password, callback) => {
    const liveTable = tableStore.get(tableId)
    if (!liveTable) return callback(false, 'Mesa no encontrada')
    if (liveTable.info.status !== 'waiting') return callback(false, 'La partida ya comenzó')
    if (liveTable.info.players.length >= liveTable.info.config.maxPlayers) {
      return callback(false, 'Mesa llena')
    }

    // Verificar contraseña si la mesa es privada
    if (liveTable.info.config.isPrivate) {
      const isValid = password === (liveTable as any).password
      if (!isValid) return callback(false, 'Contraseña incorrecta')
    }

    // Salir de mesa anterior si estaba en una
    if (socket.data.tableId) {
      socket.leave(socket.data.tableId)
    }

    // Asignar asiento
    const takenSeats = liveTable.info.players.map((p) => p.seat)
    const seat = ([0, 1, 2, 3] as const).find((s) => !takenSeats.includes(s))!

    const player = {
      userId,
      username,
      seat,
      tileCount: 0,
      isConnected: true,
    }
    liveTable.info.players.push(player)
    liveTable.socketMap.set(socket.id, userId)
    socket.data.tableId = tableId

    socket.join(tableId)
    socket.leave('lobby')

    io.to(tableId).emit('table:updated', liveTable.info)
    io.to('lobby').emit('lobby:tables', tableStore.getAllTableInfos())

    callback(true)
  })

  // ---- Abandonar mesa ----------------------------------------
  socket.on('table:leave', () => {
    leaveCurrentTable(io, socket)
  })

  socket.on('disconnect', () => {
    leaveCurrentTable(io, socket)
    // Actualizar lista de usuarios en lobby
    const remaining = Array.from(io.sockets.sockets.values()).map((s) => ({
      userId: s.data.userId,
      username: s.data.username,
    }))
    io.to('lobby').emit('lobby:users', remaining)
  })
}

function leaveCurrentTable(io: IO, socket: Sock) {
  const { tableId, userId } = socket.data
  if (!tableId) return

  const liveTable = tableStore.get(tableId)
  if (liveTable) {
    liveTable.info.players = liveTable.info.players.filter((p) => p.userId !== userId)
    liveTable.socketMap.delete(socket.id)

    if (liveTable.info.players.length === 0) {
      tableStore.remove(tableId)
      io.to('lobby').emit('lobby:tables', tableStore.getAllTableInfos())
    } else {
      io.to(tableId).emit('table:updated', liveTable.info)
    }
  }

  socket.leave(tableId)
  socket.data.tableId = undefined
  socket.join('lobby')
}
