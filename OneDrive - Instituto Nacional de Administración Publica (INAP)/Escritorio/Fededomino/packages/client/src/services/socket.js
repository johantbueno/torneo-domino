// ============================================================
// socket.ts — Singleton de Socket.io con token de Firebase Auth
// ============================================================
import { io } from 'socket.io-client';
let socket = null;
export function getSocket(token) {
    if (!socket || !socket.connected) {
        socket = io(import.meta.env.VITE_SERVER_URL || 'http://localhost:4000', {
            auth: { token },
            autoConnect: true,
            reconnection: true,
            reconnectionAttempts: 5,
        });
    }
    return socket;
}
export function disconnectSocket() {
    socket?.disconnect();
    socket = null;
}
