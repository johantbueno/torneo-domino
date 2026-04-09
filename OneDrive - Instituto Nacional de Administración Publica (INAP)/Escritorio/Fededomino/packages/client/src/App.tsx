import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './stores/authStore'
import LoginPage from './pages/LoginPage'
import LobbyPage from './pages/LobbyPage'
import GamePage from './pages/GamePage'

function App() {
  const { user } = useAuthStore()

  return (
    <Router>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/lobby"
          element={user ? <LobbyPage /> : <Navigate to="/login" />}
        />
        <Route
          path="/game/:tableId"
          element={user ? <GamePage /> : <Navigate to="/login" />}
        />
        <Route path="/" element={<Navigate to={user ? "/lobby" : "/login"} />} />
      </Routes>
    </Router>
  )
}

export default App
