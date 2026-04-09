// ============================================================
// @domino/shared — Tipos compartidos cliente ↔ servidor
// REGLA: La lógica del juego SIEMPRE se valida en el servidor.
//        El cliente solo usa estos tipos para renderizar.
// ============================================================

// --- Ficha de dominó ---
export interface Tile {
  id: string       // ej: "6-4"
  left: number     // valor 0-6
  right: number    // valor 0-6
}

// Genera el set completo de 28 fichas de dominó latino
export function generateFullSet(): Tile[] {
  const tiles: Tile[] = []
  for (let i = 0; i <= 6; i++) {
    for (let j = i; j <= 6; j++) {
      tiles.push({ id: `${i}-${j}`, left: i, right: j })
    }
  }
  return tiles
}

// --- Posiciones en la mesa ---
export type SeatPosition = 0 | 1 | 2 | 3  // 0=Sur, 1=Oeste, 2=Norte, 3=Este

// --- Estado público de un jugador (lo que TODOS ven) ---
export interface PublicPlayer {
  userId: string
  username: string
  avatar?: string
  seat: SeatPosition
  tileCount: number    // cuántas fichas tiene en la mano (no cuáles)
  isConnected: boolean
}

// --- Extremos del tablero ---
export interface BoardEnds {
  left: number | null   // extremo izquierdo disponible (null si tablero vacío)
  right: number | null  // extremo derecho disponible
}

// --- Una ficha colocada en el tablero ---
export interface PlacedTile {
  tile: Tile
  side: 'left' | 'right'  // en qué extremo se colocó
  playerId: string
}

// --- Configuración de una mesa ---
export interface TableConfig {
  maxPlayers: 2 | 4
  pointsToWin: 100 | 150 | 200
  rotatingHand: boolean  // mano rotada entre rondas
  isPrivate: boolean
  password?: string
}

// --- Estado de una mesa (Lobby) ---
export type TableStatus = 'waiting' | 'playing' | 'finished'

export interface TableInfo {
  id: string
  name: string
  config: TableConfig
  status: TableStatus
  players: PublicPlayer[]
  spectatorCount: number
  createdAt: string
}

// --- Estado del juego (lo que el servidor envía a TODOS los jugadores) ---
export interface PublicGameState {
  tableId: string
  round: number
  board: PlacedTile[]
  boardEnds: BoardEnds
  currentTurn: string         // userId de quien debe jugar
  players: PublicPlayer[]
  scores: Record<string, number>  // userId → puntos acumulados en la partida
  roundScores: Record<string, number>  // userId → puntos en la ronda actual
  status: 'playing' | 'round_end' | 'game_over'
  winner?: string             // userId del ganador
  lastMove?: GameMove
  passCount: number           // cuántas veces seguidas se ha pasado (tranque)
}

// --- Movimiento de un jugador ---
export interface GameMove {
  playerId: string
  type: 'place' | 'pass'
  tile?: Tile
  side?: 'left' | 'right'
  timestamp: number
}

// ============================================================
// Eventos Socket.io — cliente → servidor (emit)
// ============================================================
export interface ClientToServerEvents {
  // Lobby
  'table:create': (config: TableConfig, callback: (tableId: string) => void) => void
  'table:join': (tableId: string, password: string | undefined, callback: (ok: boolean, error?: string) => void) => void
  'table:leave': () => void
  'table:ready': () => void  // el jugador está listo para empezar

  // Juego
  'game:move': (move: Omit<GameMove, 'playerId' | 'timestamp'>, callback: (ok: boolean, error?: string) => void) => void

  // Chat
  'chat:message': (text: string, scope: 'global' | 'table') => void
}

// ============================================================
// Eventos Socket.io — servidor → cliente (on)
// ============================================================
export interface ServerToClientEvents {
  // Lobby
  'lobby:tables': (tables: TableInfo[]) => void
  'lobby:users': (users: { userId: string; username: string }[]) => void
  'table:updated': (table: TableInfo) => void

  // Juego
  'game:state': (state: PublicGameState) => void
  'game:your-tiles': (tiles: Tile[]) => void  // solo para el receptor
  'game:move-played': (move: GameMove) => void
  'game:error': (message: string) => void

  // Chat
  'chat:message': (msg: ChatMessage) => void

  // Sistema
  'error': (message: string) => void
}

export interface ChatMessage {
  id: string
  userId: string
  username: string
  text: string
  scope: 'global' | 'table'
  tableId?: string
  timestamp: number
}

// ============================================================
// Datos entre sockets del mismo servidor (socket.data)
// ============================================================
export interface SocketData {
  userId: string
  username: string
  tableId?: string
}
