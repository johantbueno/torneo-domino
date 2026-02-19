// server/src/routes/partidas.js
import { Router } from 'express'
import { getDb } from '../database.js'

const router = Router()

// GET /api/partidas?torneoId=xxx&ronda=1
router.get('/', (req, res) => {
  try {
    const { torneoId, ronda } = req.query
    if (!torneoId) return res.status(400).json({ success: false, error: 'torneoId es requerido' })

    let query = `
      SELECT p.*,
        j1.nombre as jugador1_nombre, j1.numero as jugador1_numero, j1.mesa as jugador1_mesa,
        j2.nombre as jugador2_nombre, j2.numero as jugador2_numero, j2.mesa as jugador2_mesa
      FROM partidas p
      JOIN jugadores j1 ON p.jugador1_id = j1.id
      JOIN jugadores j2 ON p.jugador2_id = j2.id
      WHERE p.torneo_id = ?`
    const params = [torneoId]

    if (ronda) { query += ' AND p.ronda = ?'; params.push(Number(ronda)) }
    query += ' ORDER BY p.ronda, p.mesa'

    const partidas = getDb().prepare(query).all(...params)
    res.json({ success: true, data: partidas })
  } catch (e) {
    res.status(500).json({ success: false, error: e.message })
  }
})

// POST /api/partidas - Crear partida
router.post('/', (req, res) => {
  try {
    const { torneo_id, ronda, mesa, jugador1_id, jugador2_id, puntos1, puntos2 } = req.body

    // Validaciones
    if (!torneo_id || !ronda || !mesa || !jugador1_id || !jugador2_id)
      return res.status(400).json({ success: false, error: 'Todos los campos son requeridos' })
    if (jugador1_id === jugador2_id)
      return res.status(400).json({ success: false, error: 'Un jugador no puede jugar contra sí mismo' })
    if (puntos1 < 0 || puntos1 > 200 || puntos2 < 0 || puntos2 > 200)
      return res.status(400).json({ success: false, error: 'Puntos deben estar entre 0 y 200' })

    const db = getDb()

    // Verificar que el jugador no haya jugado ya en esta ronda
    const existeJ1 = db.prepare('SELECT id FROM partidas WHERE torneo_id = ? AND ronda = ? AND (jugador1_id = ? OR jugador2_id = ?)').get(torneo_id, ronda, jugador1_id, jugador1_id)
    if (existeJ1) return res.status(400).json({ success: false, error: 'Jugador 1 ya tiene un resultado registrado en esta ronda' })

    const existeJ2 = db.prepare('SELECT id FROM partidas WHERE torneo_id = ? AND ronda = ? AND (jugador1_id = ? OR jugador2_id = ?)').get(torneo_id, ronda, jugador2_id, jugador2_id)
    if (existeJ2) return res.status(400).json({ success: false, error: 'Jugador 2 ya tiene un resultado registrado en esta ronda' })

    const result = db.prepare('INSERT INTO partidas (torneo_id, ronda, mesa, jugador1_id, jugador2_id, puntos1, puntos2) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(torneo_id, ronda, mesa, jugador1_id, jugador2_id, puntos1, puntos2)

    const partida = db.prepare(`
      SELECT p.*, j1.nombre as jugador1_nombre, j2.nombre as jugador2_nombre
      FROM partidas p
      JOIN jugadores j1 ON p.jugador1_id = j1.id
      JOIN jugadores j2 ON p.jugador2_id = j2.id
      WHERE p.id = ?`).get(result.lastInsertRowid)

    res.status(201).json({ success: true, data: partida })
  } catch (e) {
    res.status(500).json({ success: false, error: e.message })
  }
})

// PUT /api/partidas/:id - Editar partida
router.put('/:id', (req, res) => {
  try {
    const { puntos1, puntos2 } = req.body
    if (puntos1 < 0 || puntos1 > 200 || puntos2 < 0 || puntos2 > 200)
      return res.status(400).json({ success: false, error: 'Puntos deben estar entre 0 y 200' })

    const db = getDb()
    db.prepare('UPDATE partidas SET puntos1 = ?, puntos2 = ? WHERE id = ?').run(puntos1, puntos2, req.params.id)
    const partida = db.prepare(`
      SELECT p.*, j1.nombre as jugador1_nombre, j2.nombre as jugador2_nombre
      FROM partidas p JOIN jugadores j1 ON p.jugador1_id = j1.id JOIN jugadores j2 ON p.jugador2_id = j2.id
      WHERE p.id = ?`).get(req.params.id)
    res.json({ success: true, data: partida })
  } catch (e) {
    res.status(500).json({ success: false, error: e.message })
  }
})

// DELETE /api/partidas/:id
router.delete('/:id', (req, res) => {
  try {
    getDb().prepare('DELETE FROM partidas WHERE id = ?').run(req.params.id)
    res.json({ success: true, message: 'Partida eliminada' })
  } catch (e) {
    res.status(500).json({ success: false, error: e.message })
  }
})

export default router
