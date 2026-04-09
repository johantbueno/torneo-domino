// ============================================================
// DominoEngine.ts — Lógica del juego 100% en el servidor
//
// PRINCIPIO FUNDAMENTAL: El cliente NUNCA decide qué ficha tiene
// ni si un movimiento es válido. Solo envía la intención; el
// servidor la valida contra el estado real y la rechaza si es ilegal.
// ============================================================

import { v4 as uuidv4 } from 'uuid'
import {
  Tile,
  GameMove,
  PublicGameState,
  PlacedTile,
  BoardEnds,
  PublicPlayer,
  SeatPosition,
  generateFullSet,
} from '@domino/shared'

// Estado PRIVADO de la partida (solo existe en memoria del servidor)
export interface PrivateGameState {
  tableId: string
  gameId: string
  round: number
  // Fichas de cada jugador — NUNCA se envía completo al cliente
  hands: Record<string, Tile[]>     // userId → sus fichas
  // Tablero completo
  board: PlacedTile[]
  boardEnds: BoardEnds
  // Turno
  currentTurn: string               // userId
  turnOrder: string[]               // userIds en orden de asientos
  // Puntuaciones acumuladas en la partida
  scores: Record<string, number>
  roundScores: Record<string, number>
  // Control de tranque
  passCount: number
  status: 'playing' | 'round_end' | 'game_over'
  winner?: string
  lastMove?: GameMove
  // Configuración
  pointsToWin: number
}

export class DominoEngine {
  private state: PrivateGameState

  constructor(
    tableId: string,
    gameId: string,
    players: { userId: string; seat: SeatPosition }[],
    pointsToWin: number
  ) {
    const turnOrder = [...players]
      .sort((a, b) => a.seat - b.seat)
      .map((p) => p.userId)

    this.state = {
      tableId,
      gameId,
      round: 0,
      hands: {},
      board: [],
      boardEnds: { left: null, right: null },
      currentTurn: turnOrder[0],
      turnOrder,
      scores: Object.fromEntries(turnOrder.map((id) => [id, 0])),
      roundScores: Object.fromEntries(turnOrder.map((id) => [id, 0])),
      passCount: 0,
      status: 'playing',
      pointsToWin,
    }

    this.startNewRound()
  }

  // ---- Iniciar una nueva ronda --------------------------------
  startNewRound(): void {
    const { turnOrder } = this.state
    const tiles = this.shuffle(generateFullSet())

    // Repartir: 7 fichas a cada jugador (máx 4 jugadores = 28 fichas)
    const tilesPerPlayer = Math.floor(tiles.length / turnOrder.length)
    const hands: Record<string, Tile[]> = {}
    turnOrder.forEach((userId, i) => {
      hands[userId] = tiles.slice(i * tilesPerPlayer, (i + 1) * tilesPerPlayer)
    })

    this.state.round++
    this.state.hands = hands
    this.state.board = []
    this.state.boardEnds = { left: null, right: null }
    this.state.roundScores = Object.fromEntries(turnOrder.map((id) => [id, 0]))
    this.state.passCount = 0
    this.state.status = 'playing'
    this.state.lastMove = undefined

    // El jugador con el doble más alto empieza (6-6, 5-5, etc.)
    this.state.currentTurn = this.findStartingPlayer()
  }

  // ---- Validar y ejecutar un movimiento ----------------------
  applyMove(userId: string, move: Omit<GameMove, 'playerId' | 'timestamp'>): {
    ok: boolean
    error?: string
  } {
    const { currentTurn, status } = this.state

    if (status !== 'playing') return { ok: false, error: 'La partida no está en curso' }
    if (currentTurn !== userId) return { ok: false, error: 'No es tu turno' }

    if (move.type === 'pass') {
      return this.applyPass(userId)
    }

    if (move.type === 'place') {
      return this.applyPlace(userId, move.tile!, move.side!)
    }

    return { ok: false, error: 'Movimiento inválido' }
  }

  private applyPlace(userId: string, tile: Tile, side: 'left' | 'right'): { ok: boolean; error?: string } {
    const hand = this.state.hands[userId]

    // 1. Verificar que el jugador REALMENTE tiene esa ficha
    const tileIndex = hand.findIndex((t) => t.id === tile.id)
    if (tileIndex === -1) return { ok: false, error: 'No tienes esa ficha' }

    // 2. Verificar que la ficha conecta con el extremo del tablero
    const { boardEnds, board } = this.state
    if (!this.canPlace(tile, side, boardEnds)) {
      return { ok: false, error: 'La ficha no conecta con el tablero' }
    }

    // 3. Colocar la ficha
    const placed: PlacedTile = { tile, side, playerId: userId }
    board.push(placed)
    this.updateBoardEnds(tile, side)

    // 4. Sacar la ficha de la mano del jugador
    hand.splice(tileIndex, 1)
    this.state.passCount = 0

    const fullMove: GameMove = {
      playerId: userId,
      type: 'place',
      tile,
      side,
      timestamp: Date.now(),
    }
    this.state.lastMove = fullMove

    // 5. ¿Ganó la ronda? (se quedó sin fichas)
    if (hand.length === 0) {
      this.endRound(userId, false)
      return { ok: true }
    }

    this.advanceTurn()
    return { ok: true }
  }

  private applyPass(userId: string): { ok: boolean; error?: string } {
    const hand = this.state.hands[userId]
    const { boardEnds } = this.state

    // Solo puede pasar si ninguna de sus fichas conecta
    const canPlay = hand.some(
      (t) =>
        this.canPlace(t, 'left', boardEnds) ||
        this.canPlace(t, 'right', boardEnds)
    )
    if (canPlay) return { ok: false, error: 'Tienes fichas que puedes jugar' }

    this.state.passCount++
    this.state.lastMove = {
      playerId: userId,
      type: 'pass',
      timestamp: Date.now(),
    }

    // Tranque: todos pasaron consecutivamente
    if (this.state.passCount >= this.state.turnOrder.length) {
      this.endRound(undefined, true)
      return { ok: true }
    }

    this.advanceTurn()
    return { ok: true }
  }

  // ---- Fin de ronda ------------------------------------------
  private endRound(winnerId: string | undefined, isTranque: boolean): void {
    const { scores, roundScores, hands, turnOrder, pointsToWin } = this.state

    if (isTranque) {
      // El jugador con menos puntos en mano gana la ronda
      // (y anota la suma de los puntos de todos los demás)
      const handSums = Object.fromEntries(
        turnOrder.map((id) => [id, hands[id].reduce((s, t) => s + t.left + t.right, 0)])
      )
      const minSum = Math.min(...Object.values(handSums))
      const winners = turnOrder.filter((id) => handSums[id] === minSum)
      const loserSum = turnOrder
        .filter((id) => !winners.includes(id))
        .reduce((s, id) => s + handSums[id], 0)

      // Si hay empate en tranque, se anotan la mitad cada uno
      winners.forEach((id) => {
        const pts = Math.floor(loserSum / winners.length)
        roundScores[id] = pts
        scores[id] = (scores[id] || 0) + pts
      })
      winnerId = winners[0]  // para registro
    } else if (winnerId) {
      // El ganador anota la suma de fichas restantes de todos los rivales
      const rivalSum = turnOrder
        .filter((id) => id !== winnerId)
        .reduce((s, id) => s + hands[id].reduce((ps, t) => ps + t.left + t.right, 0), 0)
      roundScores[winnerId] = rivalSum
      scores[winnerId] = (scores[winnerId] || 0) + rivalSum
    }

    this.state.status = 'round_end'

    // ¿Alguien llegó a los puntos necesarios?
    const gameWinner = turnOrder.find((id) => (scores[id] || 0) >= pointsToWin)
    if (gameWinner) {
      this.state.status = 'game_over'
      this.state.winner = gameWinner
    }
  }

  // ---- Utilidades privadas -----------------------------------
  private canPlace(tile: Tile, side: 'left' | 'right', ends: BoardEnds): boolean {
    if (ends.left === null) return true  // tablero vacío, cualquier ficha
    const target = side === 'left' ? ends.left : ends.right
    return tile.left === target || tile.right === target
  }

  private updateBoardEnds(tile: Tile, side: 'left' | 'right'): void {
    const { boardEnds } = this.state

    if (boardEnds.left === null) {
      // Primera ficha
      boardEnds.left = tile.left
      boardEnds.right = tile.right
      return
    }

    if (side === 'left') {
      // La ficha conecta con el extremo izquierdo
      const target = boardEnds.left!
      boardEnds.left = tile.left === target ? tile.right : tile.left
    } else {
      // La ficha conecta con el extremo derecho
      const target = boardEnds.right!
      boardEnds.right = tile.left === target ? tile.right : tile.left
    }
  }

  private advanceTurn(): void {
    const { turnOrder, currentTurn } = this.state
    const idx = turnOrder.indexOf(currentTurn)
    this.state.currentTurn = turnOrder[(idx + 1) % turnOrder.length]
  }

  private findStartingPlayer(): string {
    const { hands, turnOrder } = this.state
    // Busca el doble más alto (6-6, 5-5...) entre todos los jugadores
    for (let d = 6; d >= 0; d--) {
      for (const userId of turnOrder) {
        if (hands[userId].some((t) => t.left === d && t.right === d)) {
          return userId
        }
      }
    }
    return turnOrder[0]
  }

  private shuffle<T>(arr: T[]): T[] {
    const a = [...arr]
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[a[i], a[j]] = [a[j], a[i]]
    }
    return a
  }

  // ---- Getters para el handler de Socket.io -----------------

  /** Estado público: lo que todos los jugadores pueden ver */
  getPublicState(players: PublicPlayer[]): PublicGameState {
    return {
      tableId: this.state.tableId,
      round: this.state.round,
      board: this.state.board,
      boardEnds: this.state.boardEnds,
      currentTurn: this.state.currentTurn,
      players,
      scores: { ...this.state.scores },
      roundScores: { ...this.state.roundScores },
      status: this.state.status,
      winner: this.state.winner,
      lastMove: this.state.lastMove,
      passCount: this.state.passCount,
    }
  }

  /** Las fichas PRIVADAS de un jugador específico */
  getPlayerHand(userId: string): Tile[] {
    return this.state.hands[userId] ?? []
  }

  getStatus() { return this.state.status }
  getWinner() { return this.state.winner }
  getRound() { return this.state.round }
  getScores() { return { ...this.state.scores } }
}
