import { Server, Socket } from 'socket.io'
import type { ClientToServerEvents, ServerToClientEvents, SocketData } from '@domino/shared'
import { tableStore } from './tableStore'
import { DominoEngine } from '../game/DominoEngine'
import { db, COLLECTIONS } from '../middleware/firebase'
import { v4 as uuidv4 } from 'uuid'

type IO = Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>
type Sock = Socket<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>

export function registerGameHandlers(io: IO, socket: Sock) {
  const { userId } = socket.data

  // ---- Jugador listo para empezar ----------------------------
  socket.on('table:ready', () => {
    const tableId = socket.data.tableId
    if (!tableId) return

    const liveTable = tableStore.get(tableId)
    if (!liveTable || liveTable.info.status !== 'waiting') return

    const player = liveTable.info.players.find((p) => p.userId === userId)
    if (!player) return

    // Marcar como listo en el info de la mesa (temporal en memoria)
    ;(player as any).isReady = true
    io.to(tableId).emit('table:updated', liveTable.info)

    // ¿Todos listos y hay suficientes jugadores?
    const allReady = liveTable.info.players.every((p) => (p as any).isReady)
    const enough = liveTable.info.players.length >= 2

    if (allReady && enough) {
      startGame(io, tableId)
    }
  })

  // ---- Movimiento de juego -----------------------------------
  socket.on('game:move', (move, callback) => {
    const tableId = socket.data.tableId
    if (!tableId) return callback(false, 'No estás en una mesa')

    const liveTable = tableStore.get(tableId)
    if (!liveTable?.engine) return callback(false, 'La partida no ha comenzado')

    const result = liveTable.engine.applyMove(userId, move)
    if (!result.ok) return callback(false, result.error)

    // Emitir estado público a todos en la mesa
    const publicState = liveTable.engine.getPublicState(liveTable.info.players)
    io.to(tableId).emit('game:state', publicState)

    // Enviar fichas privadas a cada jugador individualmente
    for (const [sockId, uid] of liveTable.socketMap.entries()) {
      const playerSocket = io.sockets.sockets.get(sockId)
      if (playerSocket) {
        playerSocket.emit('game:your-tiles', liveTable.engine.getPlayerHand(uid))
      }
    }

    // ¿Terminó la ronda o la partida?
    if (publicState.status === 'game_over') {
      saveGameToFirestore(liveTable.engine, liveTable.info.players.map((p) => p.userId))
      liveTable.info.status = 'finished'
      liveTable.engine = null
    } else if (publicState.status === 'round_end') {
      // Pausa 3s y nueva ronda
      setTimeout(() => {
        liveTable.engine?.startNewRound()
        const newState = liveTable.engine?.getPublicState(liveTable.info.players)
        if (newState) io.to(tableId).emit('game:state', newState)
        for (const [sockId, uid] of liveTable.socketMap.entries()) {
          const s = io.sockets.sockets.get(sockId)
          s?.emit('game:your-tiles', liveTable.engine!.getPlayerHand(uid))
        }
      }, 3000)
    }

    callback(true)
  })
}

function startGame(io: IO, tableId: string) {
  const liveTable = tableStore.get(tableId)
  if (!liveTable) return

  const gameId = uuidv4()
  const players = liveTable.info.players.map((p) => ({ userId: p.userId, seat: p.seat }))

  liveTable.engine = new DominoEngine(tableId, gameId, players, liveTable.info.config.pointsToWin)
  liveTable.info.status = 'playing'

  const publicState = liveTable.engine.getPublicState(liveTable.info.players)
  io.to(tableId).emit('game:state', publicState)
  io.to(tableId).emit('table:updated', liveTable.info)

  // Enviar fichas privadas a cada jugador
  for (const [sockId, uid] of liveTable.socketMap.entries()) {
    const s = io.sockets.sockets.get(sockId)
    s?.emit('game:your-tiles', liveTable.engine.getPlayerHand(uid))
  }
}

async function saveGameToFirestore(engine: DominoEngine, playerIds: string[]) {
  try {
    const scores = engine.getScores()
    const winnerId = engine.getWinner()

    // Guardar partida en historial
    await db.collection(COLLECTIONS.GAMES).add({
      playerIds,
      scores,
      winnerId,
      rounds: engine.getRound(),
      endedAt: new Date().toISOString(),
    })

    // Actualizar estadísticas de cada jugador en Firestore
    const batch = db.batch()
    for (const uid of playerIds) {
      const ref = db.collection(COLLECTIONS.USERS).doc(uid)
      const isWinner = uid === winnerId
      batch.update(ref, {
        gamesPlayed: (await ref.get()).data()?.gamesPlayed + 1 || 1,
        gamesWon: isWinner ? ((await ref.get()).data()?.gamesWon || 0) + 1 : (await ref.get()).data()?.gamesWon || 0,
        gamesLost: !isWinner ? ((await ref.get()).data()?.gamesLost || 0) + 1 : (await ref.get()).data()?.gamesLost || 0,
        pointsFor: ((await ref.get()).data()?.pointsFor || 0) + (scores[uid] || 0),
      })
    }
    await batch.commit()
  } catch (err) {
    console.error('[Firestore] Error guardando partida:', err)
  }
}
