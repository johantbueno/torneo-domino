// shared/types.js - Constantes y helpers compartidos

export const LETRAS_MESA = ['A', 'B', 'C', 'D']
export const MAX_RONDAS = 7
export const MIN_PUNTOS = 0
export const MAX_PUNTOS = 200

/**
 * Genera array de nombres de mesas: 1A, 1B, 1C, 1D, 2A, ...
 * @param {number} numJugadores
 * @returns {string[]}
 */
export function generarMesas(numJugadores) {
  const mesas = []
  const numMesas = Math.ceil(numJugadores / 2)
  for (let i = 1; mesas.length < numMesas; i++) {
    for (const letra of LETRAS_MESA) {
      mesas.push(`${i}${letra}`)
      if (mesas.length >= numMesas) break
    }
  }
  return mesas
}

/**
 * Calcula estadísticas de un jugador dado sus partidas
 * @param {number} jugadorId
 * @param {Array} partidas
 * @returns {Object}
 */
export function calcularEstadisticas(jugadorId, partidas) {
  let jj = 0, jg = 0, jp = 0, paf = 0, pec = 0

  for (const p of partidas) {
    if (p.jugador1_id === jugadorId) {
      jj++
      paf += p.puntos1
      pec += p.puntos2
      if (p.puntos1 > p.puntos2) jg++
      else if (p.puntos2 > p.puntos1) jp++
    } else if (p.jugador2_id === jugadorId) {
      jj++
      paf += p.puntos2
      pec += p.puntos1
      if (p.puntos2 > p.puntos1) jg++
      else if (p.puntos1 > p.puntos2) jp++
    }
  }

  const puntos = paf - pec
  return { jj, jg, jp, paf, pec, puntos, efectividad: puntos }
}
