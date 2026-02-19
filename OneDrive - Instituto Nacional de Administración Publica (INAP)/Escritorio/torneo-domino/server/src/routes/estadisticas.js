// server/src/routes/estadisticas.js
import { Router } from 'express'
import { getDb } from '../database.js'
import { calcularEstadisticas } from '../../../shared/types.js'

const router = Router()

// GET /api/estadisticas?torneoId=xxx&ronda=1
router.get('/', (req, res) => {
  try {
    const { torneoId, ronda } = req.query
    if (!torneoId) return res.status(400).json({ success: false, error: 'torneoId es requerido' })

    const db = getDb()
    const jugadores = db.prepare('SELECT * FROM jugadores WHERE torneo_id = ? AND activo = 1').all(torneoId)

    let partidasQuery = 'SELECT * FROM partidas WHERE torneo_id = ?'
    const params = [torneoId]
    if (ronda) { partidasQuery += ' AND ronda <= ?'; params.push(Number(ronda)) }
    const partidas = db.prepare(partidasQuery).all(...params)

    const estadisticas = jugadores.map(j => {
      const stats = calcularEstadisticas(j.id, partidas)
      return {
        jugador_id: j.id,
        nombre: j.nombre,
        numero: j.numero,
        mesa: j.mesa,
        ...stats
      }
    })

    // Ordenar: puntos desc, luego paf desc
    estadisticas.sort((a, b) => {
      if (b.puntos !== a.puntos) return b.puntos - a.puntos
      return b.paf - a.paf
    })

    // Asignar posición
    estadisticas.forEach((e, i) => { e.posicion = i + 1 })

    res.json({ success: true, data: estadisticas })
  } catch (e) {
    res.status(500).json({ success: false, error: e.message })
  }
})

// GET /api/estadisticas/resumen?torneoId=xxx
router.get('/resumen', (req, res) => {
  try {
    const { torneoId } = req.query
    if (!torneoId) return res.status(400).json({ success: false, error: 'torneoId es requerido' })

    const db = getDb()
    const totalJugadores = db.prepare('SELECT COUNT(*) as total FROM jugadores WHERE torneo_id = ? AND activo = 1').get(torneoId)
    const totalPartidas = db.prepare('SELECT COUNT(*) as total FROM partidas WHERE torneo_id = ?').get(torneoId)
    const rondasJugadas = db.prepare('SELECT COUNT(DISTINCT ronda) as total FROM partidas WHERE torneo_id = ?').get(torneoId)
    const mesasActivas = db.prepare('SELECT COUNT(DISTINCT mesa) as total FROM jugadores WHERE torneo_id = ? AND activo = 1 AND mesa IS NOT NULL').get(torneoId)

    res.json({
      success: true,
      data: {
        total_jugadores: totalJugadores.total,
        total_partidas: totalPartidas.total,
        rondas_jugadas: rondasJugadas.total,
        mesas_activas: mesasActivas.total
      }
    })
  } catch (e) {
    res.status(500).json({ success: false, error: e.message })
  }
})

export default router
