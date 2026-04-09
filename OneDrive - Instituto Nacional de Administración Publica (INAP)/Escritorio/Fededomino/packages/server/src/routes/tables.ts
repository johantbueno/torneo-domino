import { Router, Request, Response } from 'express'
import { tableStore } from '../socket/tableStore'

export const tablesRouter = Router()

// GET /api/tables — lista de mesas activas (para el lobby inicial)
tablesRouter.get('/', (_req: Request, res: Response) => {
  try {
    const tables = tableStore.getAllTableInfos()
    res.json({ tables })
  } catch {
    res.status(500).json({ error: 'Error interno del servidor' })
  }
})
