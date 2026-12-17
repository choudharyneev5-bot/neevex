import { cert, getApps, initializeApp, ServiceAccount } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import firebaseConfig from '../../firebase-applet-config.json';

if (!getApps().length) {
  const envProjectId =
    process.env.FIREBASE_PROJECT_ID?.trim() ||
    process.env.VITE_FIREBASE_PROJECT_ID?.trim() ||
    firebaseConfig.projectId;
  const serviceAccountRaw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (serviceAccountRaw) {
    const parsed = JSON.parse(serviceAccountRaw) as ServiceAccount;
    initializeApp({
      credential: cert(parsed),
      projectId: parsed.projectId || envProjectId,
    });
  } else {
    initializeApp({
      projectId: envProjectId,
    });
  }
}

export const adminAuth = getAuth();
