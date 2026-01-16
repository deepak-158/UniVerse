import { initializeApp } from 'firebase/app';
import { getFirestore, enableIndexedDbPersistence } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCm3V4s-PTAiJTFOBMUnUBmoPUArZShklk",
  authDomain: "uniserve-503a7.firebaseapp.com",
  projectId: "uniserve-503a7",
  storageBucket: "uniserve-503a7.firebasestorage.app",
  messagingSenderId: "992356515706",
  appId: "1:992356515706:web:1685ad2653c32ff5f220c3",
  measurementId: "G-02BH9NTJN6"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize services
export const db = getFirestore(app);
export const auth = getAuth(app);

// Enable offline persistence
enableIndexedDbPersistence(db).catch((err) => {
  if (err.code === 'failed-precondition') {
    // Multiple tabs open, persistence can only be enabled in one tab at a time
    console.warn('Persistence failed: Multiple tabs open');
  } else if (err.code === 'unimplemented') {
    // Browser doesn't support persistence
    console.warn('Persistence not supported in this browser');
  }
});

export default app;

