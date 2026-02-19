import React, { useEffect, useState } from 'react'
import useTorneoStore from '../stores/torneoStore.js'
import { estadisticasApi, partidasApi } from '../services/api.js'

// ── PDF generation (pure JS, no external fonts needed) ──────────────────────
function generarPDFMesa({ torneo, mesa, jugadores, ronda }) {
  // Dynamic import to keep bundle clean
  return import('jspdf').then(({ jsPDF }) => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' })
    const W = doc.internal.pageSize.getWidth()

    // Header
    doc.setFillColor(29, 78, 216)
    doc.rect(0, 0, W, 28, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(18)
    doc.setFont('helvetica', 'bold')
    doc.text('TORNEO DE DOMINO', W / 2, 12, { align: 'center' })
    doc.setFontSize(11)
    doc.setFont('helvetica', 'normal')
    doc.text(torneo.nombre, W / 2, 20, { align: 'center' })
    doc.text(`Fecha: ${torneo.fecha}`, W / 2, 26, { align: 'center' })

    // Mesa / Ronda info
    doc.setTextColor(0, 0, 0)
    doc.setFontSize(14)
    doc.setFont('helvetica', 'bold')
    doc.text(`MESA: ${mesa}`, 20, 42)
    doc.text(`RONDA: ${ronda}`, W - 20, 42, { align: 'right' })
    doc.setLineWidth(0.5)
    doc.line(15, 46, W - 15, 46)

    // Players section
    const players = jugadores.filter(j => j.mesa === mesa)
    let y = 58

    players.forEach((j, idx) => {
      doc.setFontSize(11)
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(29, 78, 216)
      doc.text(`Jugador ${idx + 1}:`, 20, y)
      doc.setTextColor(0, 0, 0)
      doc.setFont('helvetica', 'normal')
      doc.text(j.nombre, 60, y)

      // Points box
      doc.setFontSize(10)
      doc.text('Puntos:', 20, y + 10)
      doc.setLineWidth(0.3)
      doc.rect(45, y + 5, 40, 10)

      y += 28
    })

    // Winner line
    doc.setLineWidth(0.5)
    doc.line(15, y, W - 15, y)
    y += 10
    doc.setFontSize(11)
    doc.setFont('helvetica', 'bold')
    doc.text('Ganador:', 20, y)
    doc.setLineWidth(0.3)
    doc.line(50, y, W - 20, y)

    y += 18
    doc.text('Firma anotador:', 20, y)
    doc.line(60, y, W - 20, y)

    // Footer
    doc.setFontSize(8)
    doc.setTextColor(150, 150, 150)
    doc.setFont('helvetica', 'normal')
    doc.text('Torneo Domino PWA - Sistema de Gestion', W / 2, 270, { align: 'center' })

    doc.save(`Planilla-Mesa-${mesa}-Ronda-${ronda}.pdf`)
  })
}

function generarPDFPosiciones({ torneo, estadisticas, ronda }) {
  return import('jspdf').then(({ jsPDF }) => {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'letter' })
    const W = doc.internal.pageSize.getWidth()

    // Header
    doc.setFillColor(29, 78, 216)
    doc.rect(0, 0, W, 25, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(16)
    doc.setFont('helvetica', 'bold')
    doc.text('TABLA DE POSICIONES - TORNEO DE DOMINO', W / 2, 11, { align: 'center' })
    doc.setFontSize(10)
    doc.setFont('helvetica', 'normal')
    doc.text(`${torneo.nombre} | ${torneo.fecha} | ${ronda ? 'Ronda ' + ronda : 'Acumulado'}`, W / 2, 20, { align: 'center' })

    // Table header
    const cols = [
      { label: 'POS', x: 15, w: 15 },
      { label: 'NOMBRE', x: 30, w: 65 },
      { label: 'MESA', x: 95, w: 20 },
      { label: 'JJ', x: 115, w: 15 },
      { label: 'JG', x: 130, w: 15 },
      { label: 'JP', x: 145, w: 15 },
      { label: 'PAF', x: 160, w: 20 },
      { label: 'PEC', x: 180, w: 20 },
      { label: 'PUNTOS', x: 200, w: 25 },
      { label: 'EFEC', x: 225, w: 25 },
    ]

    let y = 32
    doc.setFillColor(240, 240, 240)
    doc.rect(10, y - 5, W - 20, 8, 'F')
    doc.setTextColor(0, 0, 0)
    doc.setFontSize(8)
    doc.setFont('helvetica', 'bold')
    cols.forEach(c => doc.text(c.label, c.x, y))
    y += 6

    doc.setFont('helvetica', 'normal')
    estadisticas.forEach((e, i) => {
      if (y > 185) {
        doc.addPage()
        y = 20
      }
      if (i % 2 === 0) {
        doc.setFillColor(248, 250, 252)
        doc.rect(10, y - 4, W - 20, 7, 'F')
      }
      // Medal colors for top 3
      if (e.posicion === 1) doc.setTextColor(161, 108, 0)
      else if (e.posicion === 2) doc.setTextColor(100, 100, 100)
      else if (e.posicion === 3) doc.setTextColor(140, 80, 0)
      else doc.setTextColor(0, 0, 0)

      doc.text(String(e.posicion), cols[0].x, y)
      doc.setTextColor(0, 0, 0)
      doc.text(e.nombre.substring(0, 28), cols[1].x, y)
      doc.text(e.mesa || '-', cols[2].x, y)
      doc.text(String(e.jj), cols[3].x, y)
      doc.text(String(e.jg), cols[4].x, y)
      doc.text(String(e.jp), cols[5].x, y)
      doc.text(String(e.paf), cols[6].x, y)
      doc.text(String(e.pec), cols[7].x, y)

      // Color puntos
      if (e.puntos > 0) doc.setTextColor(22, 163, 74)
      else if (e.puntos < 0) doc.setTextColor(220, 38, 38)
      doc.setFont('helvetica', 'bold')
      doc.text(String(e.puntos), cols[8].x, y)
      doc.setFont('helvetica', 'normal')
      doc.setTextColor(29, 78, 216)
      doc.text(String(e.efectividad), cols[9].x, y)
      doc.setTextColor(0, 0, 0)

      y += 7
    })

    doc.setFontSize(7)
    doc.setTextColor(150)
    doc.text(`Generado: ${new Date().toLocaleString('es-DO')}`, W / 2, 200, { align: 'center' })

    doc.save(`Posiciones-${torneo.nombre.replace(/\s+/g, '-')}-${ronda ? 'R' + ronda : 'Total'}.pdf`)
  })
}

function generarPDFRonda({ torneo, jugadores, ronda }) {
  return import('jspdf').then(({ jsPDF }) => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' })
    const W = doc.internal.pageSize.getWidth()

    doc.setFillColor(29, 78, 216)
    doc.rect(0, 0, W, 25, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(16)
    doc.setFont('helvetica', 'bold')
    doc.text(`PLANILLA RONDA ${ronda}`, W / 2, 11, { align: 'center' })
    doc.setFontSize(10)
    doc.setFont('helvetica', 'normal')
    doc.text(`${torneo.nombre} | ${torneo.fecha}`, W / 2, 20, { align: 'center' })

    // Group jugadores by mesa
    const mesaMap = {}
    jugadores.filter(j => j.mesa).forEach(j => {
      if (!mesaMap[j.mesa]) mesaMap[j.mesa] = []
      mesaMap[j.mesa].push(j)
    })
    const mesas = Object.keys(mesaMap).sort()

    let y = 35
    mesas.forEach((mesa, idx) => {
      if (y > 240) { doc.addPage(); y = 20 }

      const players = mesaMap[mesa]
      const boxH = 28

      doc.setFillColor(239, 246, 255)
      doc.rect(15, y, W - 30, boxH, 'F')
      doc.setLineWidth(0.3)
      doc.setDrawColor(147, 197, 253)
      doc.rect(15, y, W - 30, boxH)

      doc.setTextColor(29, 78, 216)
      doc.setFontSize(10)
      doc.setFont('helvetica', 'bold')
      doc.text(`Mesa ${mesa}`, 20, y + 7)

      doc.setTextColor(0, 0, 0)
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(9)

      players.forEach((p, pi) => {
        const py = y + 14 + pi * 9
        doc.text(`J${pi + 1}: ${p.nombre}`, 20, py)
        doc.text('Pts:', 120, py)
        doc.rect(130, py - 4, 30, 6)
      })

      y += boxH + 5
    })

    doc.setFontSize(7)
    doc.setTextColor(150)
    doc.text(`Generado: ${new Date().toLocaleString('es-DO')}`, W / 2, 278, { align: 'center' })

    doc.save(`Planilla-Ronda-${ronda}-${torneo.nombre.replace(/\s+/g, '-')}.pdf`)
  })
}

// ── Component ────────────────────────────────────────────────────────────────
export default function Planillas() {
  const { torneo, jugadores, fetchJugadores } = useTorneoStore()
  const [estadisticas, setEstadisticas] = useState([])
  const [ronda, setRonda] = useState('')
  const [mesa, setMesa] = useState('')
  const [loading, setLoading] = useState('')

  useEffect(() => {
    if (torneo) {
      fetchJugadores()
      if (torneo.ronda_actual) setRonda(String(torneo.ronda_actual))
    }
  }, [torneo])

  useEffect(() => {
    if (!torneo) return
    estadisticasApi.getTabla(torneo.id, ronda || undefined)
      .then(r => setEstadisticas(r.data || []))
      .catch(() => {})
  }, [torneo, ronda])

  // Unique mesas from jugadores
  const mesas = [...new Set(jugadores.filter(j => j.mesa).map(j => j.mesa))].sort((a, b) => {
    const n = parseInt(a) - parseInt(b)
    return n !== 0 ? n : a.localeCompare(b)
  })

  const handle = async (type, fn) => {
    setLoading(type)
    try { await fn() } catch (e) { alert('Error: ' + e.message) }
    finally { setLoading('') }
  }

  if (!torneo) return (
    <div className="p-6 text-center text-gray-500">No hay torneo activo.</div>
  )

  return (
    <div className="p-4 max-w-lg mx-auto space-y-4">
      <h2 className="text-xl font-bold text-gray-900">🖨️ Planillas e Informes</h2>

      {/* Filtros */}
      <div className="card p-4 space-y-3">
        <h3 className="font-semibold text-gray-700">Configuración</h3>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Ronda</label>
            <select className="input" value={ronda} onChange={e => setRonda(e.target.value)}>
              <option value="">Acumulado</option>
              {Array.from({ length: torneo.rondas_totales }, (_, i) => i + 1).map(r => (
                <option key={r} value={r}>Ronda {r}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Mesa</label>
            <select className="input" value={mesa} onChange={e => setMesa(e.target.value)}>
              <option value="">Seleccionar...</option>
              {mesas.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Planilla por mesa */}
      <div className="card p-4">
        <div className="flex items-start gap-3 mb-3">
          <span className="text-2xl">📋</span>
          <div>
            <h3 className="font-semibold text-gray-800">Planilla por Mesa</h3>
            <p className="text-sm text-gray-500">Hoja de anotación para una mesa específica con campos para firmar</p>
          </div>
        </div>
        <button
          className="btn-primary w-full"
          disabled={!mesa || !!loading}
          onClick={() => handle('mesa', () => generarPDFMesa({
            torneo, mesa, jugadores, ronda: ronda || torneo.ronda_actual
          }))}>
          {loading === 'mesa' ? '⏳ Generando...' : `📥 Descargar Mesa ${mesa || '(selecciona mesa)'}`}
        </button>
      </div>

      {/* Planilla por ronda */}
      <div className="card p-4">
        <div className="flex items-start gap-3 mb-3">
          <span className="text-2xl">📄</span>
          <div>
            <h3 className="font-semibold text-gray-800">Planilla por Ronda</h3>
            <p className="text-sm text-gray-500">Todas las mesas de una ronda en un solo documento</p>
          </div>
        </div>
        <button
          className="btn-primary w-full"
          disabled={!ronda || !!loading}
          onClick={() => handle('ronda', () => generarPDFRonda({
            torneo, jugadores, ronda: Number(ronda)
          }))}>
          {loading === 'ronda' ? '⏳ Generando...' : `📥 Descargar Ronda ${ronda || '(selecciona ronda)'}`}
        </button>
      </div>

      {/* Tabla de posiciones PDF */}
      <div className="card p-4">
        <div className="flex items-start gap-3 mb-3">
          <span className="text-2xl">🏆</span>
          <div>
            <h3 className="font-semibold text-gray-800">Tabla de Posiciones PDF</h3>
            <p className="text-sm text-gray-500">
              Clasificación completa con todas las estadísticas
              {ronda ? ` (Ronda ${ronda})` : ' (Acumulado)'}
            </p>
          </div>
        </div>
        <button
          className="btn-success w-full"
          disabled={estadisticas.length === 0 || !!loading}
          onClick={() => handle('posiciones', () => generarPDFPosiciones({
            torneo, estadisticas, ronda: ronda || null
          }))}>
          {loading === 'posiciones' ? '⏳ Generando...' : '📥 Descargar Posiciones PDF'}
        </button>
        {estadisticas.length === 0 && (
          <p className="text-xs text-gray-400 mt-2 text-center">Captura resultados primero para generar este PDF</p>
        )}
      </div>

      {/* Todas las planillas */}
      <div className="card p-4">
        <div className="flex items-start gap-3 mb-3">
          <span className="text-2xl">📦</span>
          <div>
            <h3 className="font-semibold text-gray-800">Todas las Planillas de Mesas</h3>
            <p className="text-sm text-gray-500">Genera una planilla por cada mesa en la ronda seleccionada</p>
          </div>
        </div>
        <button
          className="btn-ghost w-full"
          disabled={!ronda || mesas.length === 0 || !!loading}
          onClick={async () => {
            setLoading('todas')
            try {
              for (const m of mesas) {
                await generarPDFMesa({ torneo, mesa: m, jugadores, ronda: Number(ronda) })
                await new Promise(r => setTimeout(r, 300))
              }
            } catch (e) { alert('Error: ' + e.message) }
            finally { setLoading('') }
          }}>
          {loading === 'todas' ? '⏳ Generando...' : `📥 Todas las mesas (${mesas.length}) - Ronda ${ronda || '?'}`}
        </button>
      </div>

      <div className="h-4" />
    </div>
  )
}
