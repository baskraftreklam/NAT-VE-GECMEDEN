// src/firebase.js
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";

// Talepify projesine ait Firebase yapılandırması
const firebaseConfig = {
  apiKey: "AIzaSyDdlDa6cXW4PaNaqRoT70R0ChQ6-JjyMbg",
  authDomain: "talepifyproje.firebaseapp.com",
  projectId: "talepifyproje",
  storageBucket: "talepifyproje.appspot.com",
  messagingSenderId: "577053036888",
  appId: "1:577053036888:web:4d1319851a56968031152d",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
