
import firebase from "firebase/compat/app";
import "firebase/compat/analytics";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCDIjd9eENxTb5E33LrGNDqdfPi-kZTlzc",
  authDomain: "sim-original.firebaseapp.com",
  projectId: "sim-original",
  storageBucket: "sim-original.firebasestorage.app",
  messagingSenderId: "261194409510",
  appId: "1:261194409510:web:68292cd31c0ea4cabae8e7",
  measurementId: "G-5N35D78Y88"
};

// Initialize Firebase (Modular SDK)
const app = firebase.initializeApp(firebaseConfig);
export const analytics = firebase.analytics();
export const auth = getAuth(app);
