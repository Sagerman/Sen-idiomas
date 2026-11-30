/**
 * Servicio real de autenticación del Panel del Fotógrafo (`/admin`)
 * conectado a Firebase Authentication.
 */

import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { auth } from '../lib/firebase';

function mapUser(firebaseUser) {
  if (!firebaseUser) return null;
  return {
    uid: firebaseUser.uid,
    email: firebaseUser.email || '',
    displayName: firebaseUser.displayName || 'Fotógrafo SEN Idiomas',
  };
}

function mapFirebaseAuthError(error) {
  const code = error?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Correo electrónico o contraseña incorrectos.';
    case 'auth/invalid-email':
      return 'Ingresa un correo electrónico válido.';
    case 'auth/user-disabled':
      return 'Esta cuenta de fotógrafo se encuentra deshabilitada.';
    case 'auth/too-many-requests':
      return 'Demasiados intentos fallidos. Espera unos minutos antes de reintentar.';
    case 'auth/network-request-failed':
      return 'Error de conexión con Firebase. Verifica tu acceso a internet.';
    default:
      return error?.message || 'No fue posible iniciar sesión con Firebase.';
  }
}

export function getCurrentUser() {
  return mapUser(auth.currentUser);
}

export function subscribeAuthState(callback) {
  return onAuthStateChanged(auth, (firebaseUser) => {
    callback(mapUser(firebaseUser));
  });
}

export async function signInPhotographer({ email, password }) {
  const trimmedEmail = (email || '').trim();
  const rawPassword = password || '';

  if (!trimmedEmail || !trimmedEmail.includes('@')) {
    throw new Error('Ingresa un correo electrónico institucional válido.');
  }

  if (!rawPassword) {
    throw new Error('Ingresa tu contraseña.');
  }

  try {
    const credential = await signInWithEmailAndPassword(auth, trimmedEmail, rawPassword);
    return mapUser(credential.user);
  } catch (error) {
    throw new Error(mapFirebaseAuthError(error));
  }
}

export async function signOutPhotographer() {
  await signOut(auth);
}

export async function getAuthToken(forceRefresh = false) {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Tu sesión ha expirado. Inicia sesión nuevamente en /admin.');
  }
  return user.getIdToken(forceRefresh);
}
