// ============================================================
// socketAuth.ts — Verifica el token de Firebase Auth
// El cliente envía: socket = io(URL, { auth: { token: 'firebase-id-token' } })
// ============================================================
import { Socket } from 'socket.io'
import { auth } from './firebase'

export async function socketAuthMiddleware(
  socket: Socket,
  next: (err?: Error) => void
): Promise<void> {
  const token = socket.handshake.auth?.token as string | undefined

  if (!token) {
    return next(new Error('AUTH_REQUIRED'))
  }

  try {
    const decoded = await auth.verifyIdToken(token)
    socket.data.userId = decoded.uid
    socket.data.username = decoded.name || decoded.email?.split('@')[0] || 'Jugador'
    next()
  } catch {
    next(new Error('AUTH_INVALID'))
  }
}
