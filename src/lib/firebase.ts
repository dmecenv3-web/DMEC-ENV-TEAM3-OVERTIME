import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore, doc, getDocFromServer } from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";

// Initialize Firebase
const app = initializeApp({
  apiKey: firebaseConfig.apiKey,
  authDomain: firebaseConfig.authDomain,
  projectId: firebaseConfig.projectId,
  storageBucket: firebaseConfig.storageBucket,
  messagingSenderId: firebaseConfig.messagingSenderId,
  appId: firebaseConfig.appId,
});

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: "select_account"
});

// Pass the specific firestoreDatabaseId if custom, otherwise use default
export const db = firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== "(default)"
  ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
  : getFirestore(app);

export async function testConnection(): Promise<{ success: boolean; errorType?: "offline" | "other"; message?: string }> {
  try {
    await getDocFromServer(doc(db, "test", "connection"));
    return { success: true };
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    if (errMsg.includes("the client is offline") || errMsg.includes("offline") || errMsg.includes("failed-precondition")) {
      console.error("Please check your Firebase configuration. Client is offline.");
      return { success: false, errorType: "offline", message: errMsg };
    }
    // "permission-denied" or "not-found" are actually SUCCESSFUL connections (the server answered!)
    if (errMsg.includes("permission-denied") || errMsg.includes("not-found") || errMsg.includes("permission")) {
      return { success: true };
    }
    return { success: false, errorType: "other", message: errMsg };
  }
}
