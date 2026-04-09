// Con Firebase Auth, el registro y login se hacen DIRECTAMENTE
// desde el cliente (React) usando el SDK de Firebase.
// Este endpoint existe solo para crear el perfil en Firestore
// la primera vez que un usuario se registra.

import { Router, Request, Response } from 'express'
import { auth, db, COLLECTIONS } from '../middleware/firebase'

export const authRouter = Router()

// POST /api/auth/profile
// El cliente llama esto después del primer login para crear su perfil en Firestore
authRouter.post('/profile', async (req: Request, res: Response) => {
  const idToken = req.headers.authorization?.split('Bearer ')[1]
  if (!idToken) return res.status(401).json({ error: 'Token requerido' })

  try {
    const decoded = await auth.verifyIdToken(idToken)
    const { uid, name, email } = decoded

    const userRef = db.collection(COLLECTIONS.USERS).doc(uid)
    const snap = await userRef.get()

    if (!snap.exists) {
      const username = name || email?.split('@')[0] || `Jugador_${uid.slice(0, 6)}`
      await userRef.set({
        uid,
        username,
        email: email || '',
        avatar: null,
        gamesPlayed: 0,
        gamesWon: 0,
        gamesLost: 0,
        pointsFor: 0,
        pointsAgainst: 0,
        createdAt: new Date().toISOString(),
      })
      return res.status(201).json({ created: true, username })
    }

    res.json({ created: false, username: snap.data()!.username })
  } catch {
    res.status(401).json({ error: 'Token inválido' })
  }
})
