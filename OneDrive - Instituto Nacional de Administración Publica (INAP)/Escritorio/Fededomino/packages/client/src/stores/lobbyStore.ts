import { create } from 'zustand'
import type { TableInfo, ChatMessage } from '@domino/shared'
import { getSocket } from '../services/socket'

interface LobbyState {
  tables: TableInfo[]
  users: { userId: string; username: string }[]
  messages: ChatMessage[]
  setTables: (tables: TableInfo[]) => void
  updateTable: (table: TableInfo) => void
  setOnlineUsers: (users: { userId: string; username: string }[]) => void
  addMessage: (msg: ChatMessage) => void
  sendMessage: (content: string) => void
}

export const useLobbyStore = create<LobbyState>((set) => ({
  tables: [],
  users: [],
  messages: [],

  setTables: (tables) => set({ tables }),
  updateTable: (table) =>
    set((s) => ({
      tables: s.tables.some((t) => t.id === table.id)
        ? s.tables.map((t) => (t.id === table.id ? table : t))
        : [...s.tables, table],
    })),
  setOnlineUsers: (users) => set({ users }),
  addMessage: (msg) =>
    set((s) => ({
      messages: [...s.messages.slice(-99), msg], // Máximo 100 mensajes en memoria
    })),
  sendMessage: (text) => {
    try {
      const socket = getSocket('')
      socket.emit('chat:message', text, 'global')
    } catch (err) {
      console.error('Error sending message:', err)
    }
  },
}))
