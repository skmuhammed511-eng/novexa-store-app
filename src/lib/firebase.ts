import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, initializeFirestore } from 'firebase/firestore';

export const firebaseConfig = {
  projectId: 'gen-lang-client-0097568086',
  appId: '1:949541305404:web:8b974f981dccdf3b319739',
  apiKey: 'AIzaSyBMGqwrMJoff8cG3L5cRpx4Rq6GqIyKIc4',
  authDomain: 'gen-lang-client-0097568086.firebaseapp.com',
  storageBucket: 'gen-lang-client-0097568086.firebasestorage.app',
  messagingSenderId: '949541305404',
  measurementId: '',
};

export const FIRESTORE_DB_ID = 'ai-studio-ed9509f0-8187-497d-a75d-b079766e29c9';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

function createFirestoreInstance() {
  try {
    return initializeFirestore(
      app,
      {
        experimentalForceLongPolling: true,
      },
      FIRESTORE_DB_ID
    );
  } catch {
    return getFirestore(app, FIRESTORE_DB_ID);
  }
}

// Named Firestore database specified for Novexa Store
export const db = createFirestoreInstance();

// Real Firebase Auth instance (used for Owner Studio password authentication)
export const auth = getAuth(app);

export const COLLECTIONS = {
  apps: 'apps',
  channels: 'channels',
  notifications: 'notifications',
  supportTickets: 'support_tickets',
  reports: 'reports',
  appeals: 'appeals',
  officialLinks: 'official_links',
} as const;

export const OWNER_EMAIL = 'novexatbc@novexa.mail';
export const SUPPORT_GMAIL = 'novexatbc@gmail.com';
export const APPEALS_EMAIL = 'hello@novexamarket.team';

// Canonical live Vercel URL used for all app and channel share links.
export const APP_PUBLIC_BASE_URL = 'https://novexa-store-app.vercel.app';
