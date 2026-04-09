// ============================================================
// firebase.ts — Inicialización de Firebase Admin SDK
// Se usa en el servidor para verificar tokens de Firebase Auth
// y para leer/escribir en Firestore (historial, stats)
// ============================================================
import admin from 'firebase-admin'

const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT
  ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
  : undefined

if (!admin.apps.length) {
  admin.initializeApp({
    credential: serviceAccount
      ? admin.credential.cert(serviceAccount)
      : admin.credential.applicationDefault(),
    projectId: process.env.FIREBASE_PROJECT_ID,
  })
}

export const auth = admin.auth()
export const db = admin.firestore()

// Colecciones de Firestore
export const COLLECTIONS = {
  USERS: 'users',           // perfiles + estadísticas
  GAMES: 'games',           // historial de partidas terminadas
  CHAT_GLOBAL: 'chat_global', // mensajes del chat global (últimos 100)
} as const
