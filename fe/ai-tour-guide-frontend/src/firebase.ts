
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, GoogleAuthProvider } from "firebase/auth"; 
import { getStorage } from "firebase/storage"; 

const firebaseConfig = { 
  apiKey : "AIzaSyD4UFuVLygvzTcJ4ngE3cMBntvw-RVbPWc" , 
  authDomain : "japan-a1044.firebaseapp.com" , 
  projectId : "japan-a1044" , 
  storageBucket : "japan-a1044.firebasestorage.app" , 
  messagingSenderId : "1053683949822" , 
  appId : "1:1053683949822:web:e0d958a51c5761c7cb85af" 
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();