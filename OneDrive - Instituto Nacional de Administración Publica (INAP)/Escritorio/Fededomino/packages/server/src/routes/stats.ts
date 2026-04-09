import { Router, Request, Response } from 'express'
import { db, COLLECTIONS } from '../middleware/firebase'

export const statsRouter = Router()

// GET /api/stats/individual?limit=20
// Replica la tabla de DominoWorld: Pos | Nick | JG | JP | Pje | PF | PC | Dif
statsRouter.get('/individual', async (req: Request, res: Response) => {
  const limit = Math.min(Number(req.query.limit) || 20, 100)

  try {
    const snap = await db.collection(COLLECTIONS.USERS)
      .where('gamesPlayed', '>', 0)
      .orderBy('gamesWon', 'desc')
      .limit(limit)
      .get()

    const standings = snap.docs.map((doc, i) => {
      const u = doc.data()
      const jg = u.gamesWon || 0
      const jp = u.gamesLost || 0
      const pf = u.pointsFor || 0
      const pc = u.pointsAgainst || 0
      return {
        pos: i + 1,
        nick: u.username,
        avatar: u.avatar || null,
        jg,
        jp,
        pje: jg + jp > 0 ? ((jg / (jg + jp)) * 100).toFixed(2) : '0.00',
        pf,
        pc,
        dif: pf - pc,
      }
    })

    res.json({ standings })
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener estadísticas' })
  }
})
