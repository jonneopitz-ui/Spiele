import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';

export const LEGACY_GROUP_EMAIL = 'lota@spieleblock.app';
export const LEGACY_GROUP_DOC_ID = 'main';

const firebaseConfig = {
  apiKey: 'AIzaSyDIKNJNp0Jf-rVWAWQxzBTmAJxkMh1y5yI',
  authDomain: 'spieleblock-sync.firebaseapp.com',
  projectId: 'spieleblock-sync',
  storageBucket: 'spieleblock-sync.firebasestorage.app',
  messagingSenderId: '618660695198',
  appId: '1:618660695198:web:55fb60161741ae2f06bf8f',
  measurementId: 'G-7X32F415PX',
};

export const firebaseApp: FirebaseApp = initializeApp(firebaseConfig);
export const firebaseAuth: Auth = getAuth(firebaseApp);

function createFirestoreInstance(app: FirebaseApp): Firestore {
  try {
    return initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    });
  } catch {
    return getFirestore(app);
  }
}

export const firestoreDb: Firestore = createFirestoreInstance(firebaseApp);
