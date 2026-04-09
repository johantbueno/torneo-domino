// ============================================================
// authStore.ts — Estado de autenticación con Firebase Auth
// ============================================================
import { create } from 'zustand';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signInWithPopup, signOut, onAuthStateChanged, updateProfile, } from 'firebase/auth';
import { firebaseAuth, googleProvider } from '../services/firebase';
import { getSocket, disconnectSocket } from '../services/socket';
export const useAuthStore = create((set) => ({
    user: null,
    token: null,
    loading: true,
    error: null,
    init: () => {
        const unsubscribe = onAuthStateChanged(firebaseAuth, async (user) => {
            if (user) {
                const token = await user.getIdToken();
                // Crear perfil en Firestore si es primera vez
                await fetch(`${import.meta.env.VITE_SERVER_URL || 'http://localhost:4000'}/api/auth/profile`, {
                    method: 'POST',
                    headers: { Authorization: `Bearer ${token}` },
                }).catch(() => { });
                // Conectar socket
                getSocket(token);
                set({ user, token, loading: false });
            }
            else {
                disconnectSocket();
                set({ user: null, token: null, loading: false });
            }
        });
        return unsubscribe;
    },
    loginWithEmail: async (email, password) => {
        set({ error: null });
        try {
            await signInWithEmailAndPassword(firebaseAuth, email, password);
        }
        catch (err) {
            set({ error: err.message });
        }
    },
    registerWithEmail: async (email, password, username) => {
        set({ error: null });
        try {
            const cred = await createUserWithEmailAndPassword(firebaseAuth, email, password);
            await updateProfile(cred.user, { displayName: username });
        }
        catch (err) {
            set({ error: err.message });
        }
    },
    signInWithGoogle: async () => {
        set({ error: null });
        try {
            await signInWithPopup(firebaseAuth, googleProvider);
        }
        catch (err) {
            set({ error: err.message });
        }
    },
    signOut: async () => {
        await signOut(firebaseAuth);
        disconnectSocket();
    },
}));
