// server/src/index.js
import express from 'express'
import cors from 'cors'
import path from 'path'
import { fileURLToPath } from 'url'
import { getDb } from './database.js'
import torneosRouter from './routes/torneos.js'
import jugadoresRouter from './routes/jugadores.js'
import partidasRouter from './routes/partidas.js'
import estadisticasRouter from './routes/estadisticas.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT = process.env.PORT || 3000

const app = express()

app.use(cors())
app.use(express.json())

// API routes
app.use('/api/torneos', torneosRouter)
app.use('/api/jugadores', jugadoresRouter)
app.use('/api/partidas', partidasRouter)
app.use('/api/estadisticas', estadisticasRouter)

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// Exportar datos del torneo
app.get('/api/export/:torneoId', (req, res) => {
  try {
    const db = getDb()
    const torneo = db.prepare('SELECT * FROM torneos WHERE id = ?').get(req.params.torneoId)
    const jugadores = db.prepare('SELECT * FROM jugadores WHERE torneo_id = ?').all(req.params.torneoId)
    const partidas = db.prepare('SELECT * FROM partidas WHERE torneo_id = ?').all(req.params.torneoId)
    res.json({ success: true, data: { torneo, jugadores, partidas } })
  } catch (e) {
    res.status(500).json({ success: false, error: e.message })
  }
})

// Servir frontend en producción
const clientDist = path.join(__dirname, '../../client/dist')
app.use(express.static(clientDist))
app.get('*', (req, res) => {
  res.sendFile(path.join(clientDist, 'index.html'))
})

// Inicializar DB y arrancar
getDb()
app.listen(PORT, () => {
  console.log(`✅ Servidor Torneo Dominó en http://localhost:${PORT}`)
})
