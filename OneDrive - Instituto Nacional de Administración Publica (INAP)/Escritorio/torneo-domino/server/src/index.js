// server/src/index.js
import express from 'express'
import cors from 'cors'
import path from 'path'
import http from 'http'
import { fileURLToPath } from 'url'
import { getDb } from './database.js'
import torneosRouter from './routes/torneos.js'
import jugadoresRouter from './routes/jugadores.js'
import partidasRouter from './routes/partidas.js'
import estadisticasRouter from './routes/estadisticas.js'
import rondasRouter from './routes/rondas.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT = process.env.PORT || 3000
const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434'

const app = express()
app.use(cors())
app.use(express.json())

// ── API routes ────────────────────────────────────────────────────────────────
app.use('/api/torneos', torneosRouter)
app.use('/api/jugadores', jugadoresRouter)
app.use('/api/partidas', partidasRouter)
app.use('/api/estadisticas', estadisticasRouter)
app.use('/api/rondas', rondasRouter)

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// ── Export ────────────────────────────────────────────────────────────────────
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

// ── AI Comentarista (Ollama proxy) ────────────────────────────────────────────
app.post('/api/comentarista', async (req, res) => {
  try {
    const { prompt, model = 'llama3.2', torneoId } = req.body
    if (!prompt) return res.status(400).json({ success: false, error: 'prompt requerido' })

    // Build context from current tournament data
    let context = ''
    if (torneoId) {
      try {
        const db = getDb()
        const torneo = db.prepare('SELECT * FROM torneos WHERE id = ?').get(torneoId)
        const jugadores = db.prepare('SELECT * FROM jugadores WHERE torneo_id = ? AND activo = 1').all(torneoId)
        const partidas = db.prepare('SELECT * FROM partidas WHERE torneo_id = ? ORDER BY ronda DESC LIMIT 20').all(torneoId)

        context = `
TORNEO: ${torneo?.nombre || 'Sin nombre'} | Fecha: ${torneo?.fecha || ''} | Ronda: ${torneo?.ronda_actual}/${torneo?.rondas_totales}
JUGADORES ACTIVOS: ${jugadores.length}
ÚLTIMAS PARTIDAS:
${partidas.slice(0, 10).map(p => {
          const j1 = jugadores.find(j => j.id === p.jugador1_id)
          const j2 = jugadores.find(j => j.id === p.jugador2_id)
          const ganador = p.puntos1 > p.puntos2 ? j1?.nombre : j2?.nombre
          return `  R${p.ronda} Mesa ${p.mesa}: ${j1?.nombre || '?'} ${p.puntos1}-${p.puntos2} ${j2?.nombre || '?'} → Ganó: ${ganador || '?'}`
        }).join('\n')}
`
      } catch {}
    }

    const systemPrompt = `Eres el comentarista oficial de un torneo de dominó dominicano.
Eres apasionado, divertido y conoces profundamente el dominó.
Respondes SIEMPRE en español dominicano, con entusiasmo y jerga local cuando corresponda.
Contexto actual del torneo:
${context}
Responde de forma concisa (máximo 3 párrafos) y emocionante.`

    // Stream response from Ollama
    const ollamaPayload = JSON.stringify({
      model,
      prompt: `${systemPrompt}\n\nPregunta/Situación: ${prompt}`,
      stream: false
    })

    const ollamaReq = http.request(`${OLLAMA_URL}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(ollamaPayload) }
    }, ollamaRes => {
      let data = ''
      ollamaRes.on('data', chunk => { data += chunk })
      ollamaRes.on('end', () => {
        try {
          const parsed = JSON.parse(data)
          res.json({ success: true, response: parsed.response, model: parsed.model })
        } catch {
          res.json({ success: true, response: data })
        }
      })
    })

    ollamaReq.on('error', () => {
      res.json({
        success: false,
        error: 'Ollama no disponible',
        response: '⚠️ El asistente IA no está disponible en este momento. Instala Ollama en tu servidor para activar esta función.'
      })
    })

    ollamaReq.setTimeout(30000, () => {
      ollamaReq.destroy()
      res.json({ success: false, error: 'timeout', response: '⏳ El modelo tardó demasiado. Intenta con un modelo más pequeño.' })
    })

    ollamaReq.write(ollamaPayload)
    ollamaReq.end()
  } catch (e) {
    res.status(500).json({ success: false, error: e.message })
  }
})

// ── QR Info endpoint ──────────────────────────────────────────────────────────
app.get('/api/qr-info', (req, res) => {
  const host = req.headers.host || `localhost:${PORT}`
  const protocol = req.headers['x-forwarded-proto'] || 'http'
  res.json({ success: true, url: `${protocol}://${host}` })
})

// ── Serve frontend in production ──────────────────────────────────────────────
const clientDist = path.join(__dirname, '../../client/dist')
app.use(express.static(clientDist))
app.get('*', (req, res) => {
  res.sendFile(path.join(clientDist, 'index.html'))
})

// ── Start ─────────────────────────────────────────────────────────────────────
getDb()
app.listen(PORT, () => {
  console.log(`✅ Servidor Torneo Dominó → http://localhost:${PORT}`)
  console.log(`🤖 Ollama URL → ${OLLAMA_URL}`)
})
