import React, { useState, useEffect } from 'react';

export default function App() {
  const [view, setView] = useState('posiciones'); // posiciones, captura, registro
  const [posiciones, setPosiciones] = useState([]);

  useEffect(() => {
    fetch('/api/posiciones').then(res => res.json()).then(setPosiciones);
  }, [view]);

  return (
    <div className="min-h-screen bg-gray-100 p-4 pb-20">
      <header className="bg-blue-700 text-white p-4 rounded-xl shadow-lg mb-6">
        <h1 className="text-2xl font-bold text-center">🏆 GESTIÓN DOMINÓ</h1>
      </header>

      {view === 'posiciones' && (
        <div className="overflow-x-auto bg-white rounded-xl shadow">
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="p-3">Pos</th>
                <th className="p-3">Jugador</th>
                <th className="p-3">JJ</th>
                <th className="p-3">JG</th>
                <th className="p-3">PAF-PEC</th>
              </tr>
            </thead>
            <tbody>
              {posiciones.map((p, i) => (
                <tr key={i} className="border-b">
                  <td className="p-3 font-bold">{i + 1}</td>
                  <td className="p-3">{p.nombre} <span className="text-xs text-gray-400">({p.mesa})</span></td>
                  <td className="p-3">{p.jj}</td>
                  <td className="p-3 text-green-600">{p.jg}</td>
                  <td className="p-3 font-mono">{p.puntos}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Menú Inferior Estilo App Móvil */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t flex justify-around p-3 shadow-2xl">
        <button onClick={() => setView('posiciones')} className="flex flex-col items-center text-blue-600">
          <span className="text-xs">Posiciones</span>
        </button>
        <button onClick={() => setView('captura')} className="flex flex-col items-center text-gray-500">
          <span className="text-xs">Resultados</span>
        </button>
        <button onClick={() => setView('registro')} className="flex flex-col items-center text-gray-500">
          <span className="text-xs">Jugadores</span>
        </button>
      </nav>
    </div>
  );
}