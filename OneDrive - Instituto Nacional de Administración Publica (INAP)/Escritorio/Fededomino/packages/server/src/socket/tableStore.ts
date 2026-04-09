// ============================================================
// tableStore.ts — Estado en memoria de las mesas activas
// (el estado "caliente" que no queremos consultar a la DB en cada tick)
// ============================================================
import { DominoEngine } from '../game/DominoEngine'
import type { TableInfo, PublicPlayer, TableConfig } from '@domino/shared'

export interface LiveTable {
  info: TableInfo
  engine: DominoEngine | null
  // socketId → userId para rastrear desconexiones
  socketMap: Map<string, string>
  // Contraseña de mesa privada (almacenada en memoria)
  password?: string
}

class TableStore {
  private tables = new Map<string, LiveTable>()

  add(table: LiveTable) {
    this.tables.set(table.info.id, table)
  }

  get(tableId: string): LiveTable | undefined {
    return this.tables.get(tableId)
  }

  getAll(): LiveTable[] {
    return Array.from(this.tables.values())
  }

  remove(tableId: string) {
    this.tables.delete(tableId)
  }

  getAllTableInfos(): TableInfo[] {
    return this.getAll().map((lt) => lt.info)
  }
}

export const tableStore = new TableStore()
