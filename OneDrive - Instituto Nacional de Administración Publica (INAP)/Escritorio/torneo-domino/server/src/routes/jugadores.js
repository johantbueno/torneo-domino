// server/src/routes/jugadores.js
import { Router } from 'express'
import { getDb } from '../database.js'
import { generarMesas } from '../../../shared/types.js'

const router = Router()

// GET /api/jugadores?torneoId=xxx
router.get('/', (req, res) => {
  try {
    const { torneoId } = req.query
    if (!torneoId) return res.status(400).json({ success: false, error: 'torneoId es requerido' })
    const jugadores = getDb().prepare('SELECT * FROM jugadores WHERE torneo_id = ? AND activo = 1 ORDER BY numero, nombre').all(torneoId)
    res.json({ success: true, data: jugadores })
  } catch (e) {
    res.status(500).json({ success: false, error: e.message })
  }
})

// GET /api/jugadores/:id
router.get('/:id', (req, res) => {
  try {
    const j = getDb().prepare('SELECT * FROM jugadores WHERE id = ?').get(req.params.id)
    if (!j) return res.status(404).json({ success: false, error: 'Jugador no encontrado' })
    res.json({ success: true, data: j })
  } catch (e) {
    res.status(500).json({ success: false, error: e.message })
  }
})

// POST /api/jugadores
router.post('/', (req, res) => {
  try {
    const { torneo_id, nombre, numero, mesa } = req.body
    if (!torneo_id || !nombre) return res.status(400).json({ success: false, error: 'torneo_id y nombre son requeridos' })

    const db = getDb()
    const result = db.prepare('INSERT INTO jugadores (torneo_id, nombre, numero, mesa) VALUES (?, ?, ?, ?)').run(torneo_id, nombre.trim(), numero || null, mesa || null)
    const jugador = db.prepare('SELECT * FROM jugadores WHERE id = ?').get(result.lastInsertRowid)
    res.status(201).json({ success: true, data: jugador })
  } catch (e) {
    res.status(500).json({ success: false, error: e.message })
  }
})

// PUT /api/jugadores/:id
router.put('/:id', (req, res) => {
  try {
    const { nombre, numero, mesa } = req.body
    const db = getDb()
    db.prepare('UPDATE jugadores SET nombre = COALESCE(?, nombre), numero = COALESCE(?, numero), mesa = COALESCE(?, mesa) WHERE id = ?')
      .run(nombre, numero, mesa, req.params.id)
    const jugador = db.prepare('SELECT * FROM jugadores WHERE id = ?').get(req.params.id)
    res.json({ success: true, data: jugador })
  } catch (e) {
    res.status(500).json({ success: false, error: e.message })
  }
})

// DELETE /api/jugadores/:id
router.delete('/:id', (req, res) => {
  try {
    getDb().prepare('UPDATE jugadores SET activo = 0 WHERE id = ?').run(req.params.id)
    res.json({ success: true, message: 'Jugador eliminado' })
  } catch (e) {
    res.status(500).json({ success: false, error: e.message })
  }
})

// POST /api/jugadores/asignar-mesas - Asignar mesas automáticamente
router.post('/asignar-mesas', (req, res) => {
  try {
    const { torneo_id } = req.body
    if (!torneo_id) return res.status(400).json({ success: false, error: 'torneo_id es requerido' })

    const db = getDb()
    const jugadores = db.prepare('SELECT * FROM jugadores WHERE torneo_id = ? AND activo = 1 ORDER BY numero, nombre').all(torneo_id)
    const mesas = generarMesas(jugadores.length)

    const updateStmt = db.prepare('UPDATE jugadores SET mesa = ? WHERE id = ?')
    const updateMany = db.transaction((jugadores, mesas) => {
      jugadores.forEach((j, idx) => {
        const mesaIdx = Math.floor(idx / 2)
        updateStmt.run(mesas[mesaIdx] || null, j.id)
      })
    })
    updateMany(jugadores, mesas)

    const actualizados = db.prepare('SELECT * FROM jugadores WHERE torneo_id = ? AND activo = 1 ORDER BY numero, nombre').all(torneo_id)
    res.json({ success: true, data: actualizados })
  } catch (e) {
    res.status(500).json({ success: false, error: e.message })
  }
})

// POST /api/jugadores/importar - Importar lista de jugadores
router.post('/importar', (req, res) => {
  try {
    const { torneo_id, jugadores: lista } = req.body
    if (!torneo_id || !Array.isArray(lista)) return res.status(400).json({ success: false, error: 'torneo_id y jugadores[] son requeridos' })

    const db = getDb()
    const insertStmt = db.prepare('INSERT INTO jugadores (torneo_id, nombre, numero, mesa) VALUES (?, ?, ?, ?)')
    const insertMany = db.transaction((lista) => {
      for (const j of lista) {
        insertStmt.run(torneo_id, j.nombre?.trim(), j.numero || null, j.mesa || null)
      }
    })
    insertMany(lista)

    const insertados = db.prepare('SELECT * FROM jugadores WHERE torneo_id = ? AND activo = 1 ORDER BY numero, nombre').all(torneo_id)
    res.status(201).json({ success: true, data: insertados, count: lista.length })
  } catch (e) {
    res.status(500).json({ success: false, error: e.message })
  }
})

export default router
