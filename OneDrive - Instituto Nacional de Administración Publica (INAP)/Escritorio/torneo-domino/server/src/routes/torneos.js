// server/src/routes/torneos.js
import { Router } from 'express'
import { v4 as uuidv4 } from 'uuid'
import { getDb } from '../database.js'

const router = Router()

// GET /api/torneos - Todos los torneos
router.get('/', (req, res) => {
  try {
    const torneos = getDb().prepare('SELECT * FROM torneos ORDER BY created_at DESC').all()
    res.json({ success: true, data: torneos })
  } catch (e) {
    res.status(500).json({ success: false, error: e.message })
  }
})

// GET /api/torneos/activo - Torneo activo más reciente
router.get('/activo', (req, res) => {
  try {
    const torneo = getDb().prepare("SELECT * FROM torneos WHERE estado = 'activo' ORDER BY created_at DESC LIMIT 1").get()
    res.json({ success: true, data: torneo || null })
  } catch (e) {
    res.status(500).json({ success: false, error: e.message })
  }
})

// GET /api/torneos/:id
router.get('/:id', (req, res) => {
  try {
    const torneo = getDb().prepare('SELECT * FROM torneos WHERE id = ?').get(req.params.id)
    if (!torneo) return res.status(404).json({ success: false, error: 'Torneo no encontrado' })
    res.json({ success: true, data: torneo })
  } catch (e) {
    res.status(500).json({ success: false, error: e.message })
  }
})

// POST /api/torneos - Crear torneo
router.post('/', (req, res) => {
  try {
    const { nombre, fecha, rondas_totales = 7 } = req.body
    if (!nombre || !fecha) return res.status(400).json({ success: false, error: 'Nombre y fecha son requeridos' })

    const db = getDb()
    // Pausar torneos activos previos
    db.prepare("UPDATE torneos SET estado = 'pausado' WHERE estado = 'activo'").run()

    const id = uuidv4()
    db.prepare('INSERT INTO torneos (id, nombre, fecha, rondas_totales) VALUES (?, ?, ?, ?)').run(id, nombre, fecha, rondas_totales)
    const torneo = db.prepare('SELECT * FROM torneos WHERE id = ?').get(id)
    res.status(201).json({ success: true, data: torneo })
  } catch (e) {
    res.status(500).json({ success: false, error: e.message })
  }
})

// PUT /api/torneos/:id - Actualizar torneo
router.put('/:id', (req, res) => {
  try {
    const { nombre, fecha, rondas_totales, ronda_actual, estado } = req.body
    const db = getDb()
    const existing = db.prepare('SELECT * FROM torneos WHERE id = ?').get(req.params.id)
    if (!existing) return res.status(404).json({ success: false, error: 'Torneo no encontrado' })

    db.prepare(`UPDATE torneos SET
      nombre = COALESCE(?, nombre),
      fecha = COALESCE(?, fecha),
      rondas_totales = COALESCE(?, rondas_totales),
      ronda_actual = COALESCE(?, ronda_actual),
      estado = COALESCE(?, estado)
      WHERE id = ?
    `).run(nombre, fecha, rondas_totales, ronda_actual, estado, req.params.id)

    const torneo = db.prepare('SELECT * FROM torneos WHERE id = ?').get(req.params.id)
    res.json({ success: true, data: torneo })
  } catch (e) {
    res.status(500).json({ success: false, error: e.message })
  }
})

export default router
