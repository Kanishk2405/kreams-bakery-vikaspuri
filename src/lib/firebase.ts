import { getApp, getApps, initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyD4Ly4S9iBs038mGKp1AQ_ZW9VdGdu__tw',
  authDomain: 'https://firebaseapp.com',
  projectId: 'kreams-bakery-live',
  storageBucket: 'kreams-bakery-live.firebasestorage.app',
  messagingSenderId: '586368126690',
  appId: '1:586368126690:web:21b6031242a94ed430d8bb',
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

export const db = getFirestore(app);
