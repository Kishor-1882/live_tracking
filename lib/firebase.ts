import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";

// Replace these with your 'TestLiveTracking' project credentials from Firebase Console
const firebaseConfig = {
  apiKey: "AIzaSyCST7AaugIOYF-KjytJT9lsLfocZrJtlFs",
  authDomain: "livetracking-5d397.firebaseapp.com",
  projectId: "livetracking-5d397",
  storageBucket: "livetracking-5d397.firebasestorage.app",
  messagingSenderId: "506419498334",
  appId: "1:506419498334:web:6c23daf7e56f263827d3cf"
};

// const firebaseConfig = {
//   apiKey: "AIzaSyBOQW41IEVt23vHSoTiQYPFcq5zFAD1M3Y",
//   authDomain: "testlivetracking-1c71f.firebaseapp.com",
//   projectId: "testlivetracking-1c71f",
//   storageBucket: "testlivetracking-1c71f.firebasestorage.app",
//   messagingSenderId: "326925911972",
//   appId: "1:326925911972:web:a81b74da631c3df13ca331"
// };

// Initialize Firebase
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const storage = getStorage(app);

export { app, db, auth, storage };
