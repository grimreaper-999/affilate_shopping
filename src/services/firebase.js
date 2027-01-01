import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { env } from '../config/env.js';

let auth;

// Checking an ID token needs only the project ID, not a service account key.
// An object, so that tests can replace verify().
export const firebase = {
  async verify(token) {
    if (!env.firebaseProjectId) throw new Error('FIREBASE_PROJECT_ID is not set');
    auth ??= getAuth(initializeApp({ projectId: env.firebaseProjectId }));
    return auth.verifyIdToken(token);
  },
};
