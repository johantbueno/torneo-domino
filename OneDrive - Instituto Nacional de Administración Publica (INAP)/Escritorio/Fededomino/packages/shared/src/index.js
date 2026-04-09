// ============================================================
// @domino/shared — Tipos compartidos cliente ↔ servidor
// REGLA: La lógica del juego SIEMPRE se valida en el servidor.
//        El cliente solo usa estos tipos para renderizar.
// ============================================================
// Genera el set completo de 28 fichas de dominó latino
export function generateFullSet() {
    const tiles = [];
    for (let i = 0; i <= 6; i++) {
        for (let j = i; j <= 6; j++) {
            tiles.push({ id: `${i}-${j}`, left: i, right: j });
        }
    }
    return tiles;
}
