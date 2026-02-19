// server/index.js
const express = require('express');
const Database = require('better-sqlite3');
const cors = require('cors');
const path = require('path');

const app = express();
const db = new Database('database.db');

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../client/dist')));

// Inicializar Tablas
db.exec(`
  CREATE TABLE IF NOT EXISTS jugadores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    numero INTEGER,
    mesa TEXT
  );

  CREATE TABLE IF NOT EXISTS resultados (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ronda INTEGER,
    mesa TEXT,
    jugador1_id INTEGER,
    puntos1 INTEGER,
    jugador2_id INTEGER,
    puntos2 INTEGER,
    FOREIGN KEY(jugador1_id) REFERENCES jugadores(id),
    FOREIGN KEY(jugador2_id) REFERENCES jugadores(id)
  );
`);

// API: Registrar Jugador
app.post('/api/jugadores', (req, { nombre, numero, mesa }) => {
  const stmt = db.prepare('INSERT INTO jugadores (nombre, numero, mesa) VALUES (?, ?, ?)');
  const info = stmt.run(nombre, numero, mesa);
  res.json({ id: info.lastInsertRowid });
});

// API: Cargar Resultados
app.post('/api/resultados', (req, res) => {
  const { ronda, mesa, j1, p1, j2, p2 } = req.body;
  const stmt = db.prepare('INSERT INTO resultados (ronda, mesa, jugador1_id, puntos1, jugador2_id, puntos2) VALUES (?, ?, ?, ?, ?, ?)');
  stmt.run(ronda, mesa, j1, p1, j2, p2);
  res.json({ success: true });
});

// API: Tabla de Posiciones (Cálculos automáticos)
app.get('/api/posiciones', (req, res) => {
  const jugadores = db.prepare('SELECT * FROM jugadores').all();
  const resultados = db.prepare('SELECT * FROM resultados').all();

  const tabla = jugadores.map(j => {
    let jj = 0, jg = 0, jp = 0, paf = 0, pec = 0;

    resultados.forEach(r => {
      if (r.jugador1_id === j.id) {
        jj++;
        paf += r.puntos1;
        pec += r.puntos2;
        if (r.puntos1 > r.puntos2) jg++; else jp++;
      } else if (r.jugador2_id === j.id) {
        jj++;
        paf += r.puntos2;
        pec += r.puntos1;
        if (r.puntos2 > r.puntos1) jg++; else jp++;
      }
    });

    return {
      nombre: j.nombre,
      mesa: j.mesa,
      jj, jg, jp, paf, pec,
      puntos: paf - pec,
      efectividad: paf - pec // Según tu fórmula Excel
    };
  });

  // Ordenar por Puntos (Efectividad)
  tabla.sort((a, b) => b.puntos - a.puntos);
  res.json(tabla);
});

app.listen(3000, () => console.log('Servidor en puerto 3000'));