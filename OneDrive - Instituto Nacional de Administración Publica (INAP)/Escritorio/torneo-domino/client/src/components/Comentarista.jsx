import React, { useState, useRef, useEffect } from 'react'
import useTorneoStore from '../stores/torneoStore.js'
import axios from 'axios'

const PROMPTS_RAPIDOS = [
  { icon: '🏆', label: 'Líder del torneo', prompt: '¿Quién lidera el torneo y cómo está la competencia?' },
  { icon: '🎲', label: 'Resumen ronda', prompt: 'Dame un resumen emocionante de la ronda actual del torneo.' },
  { icon: '📊', label: 'Estadísticas', prompt: 'Analiza las estadísticas actuales del torneo y destaca los jugadores más destacados.' },
  { icon: '🔥', label: 'Partido caliente', prompt: '¿Cuál ha sido la partida más emocionante hasta ahora?' },
  { icon: '🤔', label: 'Predicción', prompt: '¿Quién tiene más posibilidades de ganar el torneo? Haz una predicción.' },
  { icon: '👏', label: 'Comentario final', prompt: 'Dame un comentario de cierre épico para esta ronda del torneo.' },
]

const MODELS = [
  { id: 'llama3.2', label: 'Llama 3.2 (Recomendado)' },
  { id: 'llama3.1', label: 'Llama 3.1' },
  { id: 'mistral', label: 'Mistral 7B' },
  { id: 'gemma2', label: 'Gemma 2' },
  { id: 'phi3', label: 'Phi-3 Mini' },
]

function Message({ msg }) {
  const isUser = msg.role === 'user'
  return (
    <div className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-sm shrink-0">🤖</div>}
      <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed
        ${isUser ? 'bg-blue-600 text-white rounded-br-sm' : 'bg-gray-100 text-gray-800 rounded-bl-sm'}`}>
        {msg.content}
        {msg.model && <div className="text-xs opacity-50 mt-1">Modelo: {msg.model}</div>}
      </div>
      {isUser && <div className="w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center text-sm shrink-0">👤</div>}
    </div>
  )
}

export default function Comentarista() {
  const { torneo } = useTorneoStore()
  const [messages, setMessages] = useState([{
    role: 'assistant',
    content: '¡Hola! Soy tu comentarista IA de dominó. Pregúntame sobre el torneo, los jugadores o pídeme un comentario deportivo. ¡Fuera con el que va detrás! 🎲'
  }])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [model, setModel] = useState('llama3.2')
  const [ollamaStatus, setOllamaStatus] = useState('unknown') // unknown | ok | error
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Check Ollama status
  useEffect(() => {
    axios.get('/api/health').then(() => {
      axios.post('/api/comentarista', { prompt: 'test', model }).then(r => {
        setOllamaStatus(r.data.success ? 'ok' : 'error')
      }).catch(() => setOllamaStatus('error'))
    })
  }, [])

  const sendMessage = async (text) => {
    const userText = text || input.trim()
    if (!userText || loading) return
    setInput('')
    setMessages(msgs => [...msgs, { role: 'user', content: userText }])
    setLoading(true)

    try {
      const res = await axios.post('/api/comentarista', {
        prompt: userText,
        model,
        torneoId: torneo?.id
      })
      const reply = res.data.response || '⚠️ Sin respuesta del modelo.'
      setMessages(msgs => [...msgs, { role: 'assistant', content: reply, model: res.data.model }])
      setOllamaStatus(res.data.success ? 'ok' : 'error')
    } catch (e) {
      setMessages(msgs => [...msgs, {
        role: 'assistant',
        content: '❌ Error al conectar con el servidor. Verifica que el backend esté corriendo.'
      }])
    } finally {
      setLoading(false)
    }
  }

  const handleKey = e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] max-w-2xl mx-auto p-4">
      {/* Header */}
      <div className="card p-4 mb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-xl">🤖</div>
            <div>
              <h2 className="font-bold text-gray-900">Comentarista IA</h2>
              <p className="text-xs text-gray-500">Powered by Ollama · Español dominicano</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${ollamaStatus === 'ok' ? 'bg-green-500' : ollamaStatus === 'error' ? 'bg-red-500' : 'bg-gray-400'}`} />
            <span className="text-xs text-gray-500">{ollamaStatus === 'ok' ? 'Ollama activo' : ollamaStatus === 'error' ? 'Sin Ollama' : 'Verificando...'}</span>
          </div>
        </div>

        {ollamaStatus === 'error' && (
          <div className="mt-3 bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-700">
            <strong>💡 Para activar la IA:</strong> Instala Ollama en tu VPS con <code className="bg-amber-100 px-1 rounded">ollama pull llama3.2</code> y configura <code className="bg-amber-100 px-1 rounded">OLLAMA_URL</code> en Coolify.
          </div>
        )}

        {/* Model selector */}
        <div className="mt-3">
          <select className="input text-sm" value={model} onChange={e => setModel(e.target.value)}>
            {MODELS.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
          </select>
        </div>
      </div>

      {/* Quick prompts */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-3 scrollbar-hide">
        {PROMPTS_RAPIDOS.map(p => (
          <button key={p.label} onClick={() => sendMessage(p.prompt)}
            className="shrink-0 flex items-center gap-1.5 bg-white border border-gray-200 hover:border-blue-400 hover:bg-blue-50 px-3 py-2 rounded-full text-xs font-medium text-gray-700 transition-all">
            <span>{p.icon}</span>{p.label}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-3 mb-3 pr-1">
        {messages.map((msg, i) => <Message key={i} msg={msg} />)}
        {loading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-sm shrink-0">🤖</div>
            <div className="bg-gray-100 rounded-2xl rounded-bl-sm px-4 py-3">
              <div className="flex gap-1">
                {[0,1,2].map(i => (
                  <div key={i} className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                ))}
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="card p-3 flex gap-2">
        <textarea
          className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          placeholder="Pregunta sobre el torneo..."
          rows={2}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKey}
        />
        <button onClick={() => sendMessage()}
          disabled={!input.trim() || loading}
          className="btn-primary px-4 self-end">
          {loading ? '⏳' : '➤'}
        </button>
      </div>

      {!torneo && (
        <p className="text-xs text-center text-gray-400 mt-2">
          Crea un torneo para que el comentarista tenga contexto del juego.
        </p>
      )}
    </div>
  )
}
