import { Server, Socket } from 'socket.io'
import { v4 as uuidv4 } from 'uuid'
import type { ClientToServerEvents, ServerToClientEvents, SocketData, ChatMessage } from '@domino/shared'

type IO = Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>
type Sock = Socket<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>

export function registerChatHandlers(io: IO, socket: Sock) {
  const { userId, username } = socket.data

  socket.on('chat:message', (text, scope) => {
    if (!text?.trim() || text.length > 500) return

    const msg: ChatMessage = {
      id: uuidv4(),
      userId,
      username,
      text: text.trim(),
      scope,
      tableId: scope === 'table' ? socket.data.tableId : undefined,
      timestamp: Date.now(),
    }

    if (scope === 'global') {
      io.to('lobby').emit('chat:message', msg)
    } else if (scope === 'table' && socket.data.tableId) {
      io.to(socket.data.tableId).emit('chat:message', msg)
    }
  })
}
