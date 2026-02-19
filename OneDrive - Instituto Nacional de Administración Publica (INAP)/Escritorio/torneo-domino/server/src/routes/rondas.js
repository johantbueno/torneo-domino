// server/src/routes/rondas.js
import { Router } from 'express'
import { getDb } from '../database.js'
import { calcularEstadisticas } from '../../../shared/types.js'

const router = Router()

// GET /api/rondas?torneoId=xxx
router.get('/', (req, res) => {
  try {
    const { torneoId } = req.query
    if (!torneoId) return res.status(400).json({ success: false, error: 'torneoId requerido' })
    const rondas = getDb().prepare('SELECT * FROM rondas WHERE torneo_id = ? ORDER BY numero').all(torneoId)
    res.json({ success: true, data: rondas })
  } catch (e) {
    res.status(500).json({ success: false, error: e.message })
  }
})

// POST /api/rondas/completar — mark round complete
router.post('/completar', (req, res) => {
  try {
    const { torneo_id, numero } = req.body
    const db = getDb()
    // Ensure ronda row exists
    db.prepare('INSERT OR IGNORE INTO rondas (torneo_id, numero) VALUES (?, ?)').run(torneo_id, numero)
    db.prepare('UPDATE rondas SET completada = 1 WHERE torneo_id = ? AND numero = ?').run(torneo_id, numero)
    // Advance torneo ronda_actual
    const torneo = db.prepare('SELECT * FROM torneos WHERE id = ?').get(torneo_id)
    if (torneo && numero >= torneo.ronda_actual && numero < torneo.rondas_totales) {
      db.prepare('UPDATE torneos SET ronda_actual = ? WHERE id = ?').run(numero + 1, torneo_id)
    }
    res.json({ success: true })
  } catch (e) {
    res.status(500).json({ success: false, error: e.message })
  }
})

// POST /api/rondas/swiss — generate Swiss pairings for next round
router.post('/swiss', (req, res) => {
  try {
    const { torneo_id, ronda } = req.body
    if (!torneo_id || !ronda) return res.status(400).json({ success: false, error: 'torneo_id y ronda requeridos' })

    const db = getDb()
    const jugadores = db.prepare('SELECT * FROM jugadores WHERE torneo_id = ? AND activo = 1').all(torneo_id)

    if (jugadores.length < 2) {
      return res.status(400).json({ success: false, error: 'Se necesitan al menos 2 jugadores' })
    }

    const partidas = db.prepare('SELECT * FROM partidas WHERE torneo_id = ?').all(torneo_id)

    // Calculate standings for seeding
    const standings = jugadores.map(j => {
      const stats = calcularEstadisticas(j.id, partidas)
      return { ...j, ...stats }
    }).sort((a, b) => {
      if (b.puntos !== a.puntos) return b.puntos - a.puntos
      return b.paf - a.paf
    })

    // Swiss pairing: pair 1st with 2nd, 3rd with 4th, etc.
    // Avoid rematches if possible
    const yaJugaron = new Set()
    partidas.forEach(p => {
      yaJugaron.add(`${Math.min(p.jugador1_id, p.jugador2_id)}-${Math.max(p.jugador1_id, p.jugador2_id)}`)
    })

    const pairings = []
    const used = new Set()
    const mesas = []
    let mesaNum = 1
    const LETRAS = ['A', 'B', 'C', 'D']

    // Greedy pairing
    for (let i = 0; i < standings.length; i++) {
      if (used.has(standings[i].id)) continue
      for (let j = i + 1; j < standings.length; j++) {
        if (used.has(standings[j].id)) continue
        const key = `${Math.min(standings[i].id, standings[j].id)}-${Math.max(standings[i].id, standings[j].id)}`
        if (!yaJugaron.has(key) || standings.length <= 4) {
          const letraIdx = pairings.length % 4
          const grupoNum = Math.floor(pairings.length / 4) + 1
          const mesa = `${grupoNum}${LETRAS[letraIdx]}`
          pairings.push({ j1: standings[i], j2: standings[j], mesa })
          used.add(standings[i].id)
          used.add(standings[j].id)
          break
        }
      }
    }

    // Assign mesas to jugadores
    const updateMesa = db.prepare('UPDATE jugadores SET mesa = ? WHERE id = ?')
    const updateAll = db.transaction(() => {
      pairings.forEach(({ j1, j2, mesa }) => {
        updateMesa.run(mesa, j1.id)
        updateMesa.run(mesa, j2.id)
      })
    })
    updateAll()

    // Ensure ronda row exists
    db.prepare('INSERT OR IGNORE INTO rondas (torneo_id, numero) VALUES (?, ?)').run(torneo_id, ronda)

    res.json({
      success: true,
      data: {
        pairings: pairings.map(p => ({
          mesa: p.mesa,
          jugador1: { id: p.j1.id, nombre: p.j1.nombre, puntos: p.j1.puntos },
          jugador2: { id: p.j2.id, nombre: p.j2.nombre, puntos: p.j2.puntos }
        })),
        sin_pareja: standings.filter(j => !used.has(j.id)).map(j => j.nombre)
      }
    })
  } catch (e) {
    res.status(500).json({ success: false, error: e.message })
  }
})

// POST /api/rondas/reset — delete all partidas for a round
router.post('/reset', (req, res) => {
  try {
    const { torneo_id, ronda } = req.body
    const db = getDb()
    db.prepare('DELETE FROM partidas WHERE torneo_id = ? AND ronda = ?').run(torneo_id, ronda)
    db.prepare('UPDATE rondas SET completada = 0 WHERE torneo_id = ? AND numero = ?').run(torneo_id, ronda)
    res.json({ success: true })
  } catch (e) {
    res.status(500).json({ success: false, error: e.message })
  }
})

export default router
