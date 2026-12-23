import { getApp, getApps, initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore/lite';
import firebaseConfig from '../../firebase-applet-config.json';

/*
  Herkese açık sayfalar için hafif Firestore istemcisi (yalnızca REST; gerçek zamanlı
  dinleme ve çevrimdışı önbellek yok). Tam paket (auth + firestore + storage) yalnızca
  yönetim panelinde, lib/firebase.ts üzerinden yüklenir.
*/
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
