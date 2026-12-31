"use client";
import type { FirebaseApp } from "firebase/app";
import type { Auth } from "firebase/auth";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};
const useEmulators = process.env.NEXT_PUBLIC_USE_EMULATORS === "true";

export const isAuthConfigured = Boolean(config.apiKey && config.projectId);
export const isGoogleLoginEnabled = process.env.NEXT_PUBLIC_GOOGLE_LOGIN === "true";

// Firebase is loaded on demand so it never slows down the first view of the shop.
let appPromise: Promise<FirebaseApp> | null = null;
let authPromise: Promise<Auth> | null = null;

function getApp() {
  return (appPromise ??= import("firebase/app").then(({ initializeApp }) => initializeApp(config)));
}

export function getClientAuth(): Promise<Auth> {
  return (authPromise ??= Promise.all([getApp(), import("firebase/auth")]).then(([app, sdk]) => {
    const auth = sdk.getAuth(app);
    if (useEmulators) sdk.connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
    return auth;
  }));
}

export async function currentToken(): Promise<string | null> {
  if (!isAuthConfigured) return null;
  const auth = await getClientAuth();
  await auth.authStateReady();
  return auth.currentUser ? auth.currentUser.getIdToken() : null;
}

/** Uploads admin media straight to Firebase Storage. storage.rules checks the role, type and size. */
export async function uploadMedia(file: File, folder: string, onProgress: (percent: number) => void): Promise<string> {
  const [app, sdk] = await Promise.all([getApp(), import("firebase/storage")]);
  await getClientAuth();
  const storage = sdk.getStorage(app);
  if (useEmulators && !emulatorConnected) {
    sdk.connectStorageEmulator(storage, "127.0.0.1", 9199);
    emulatorConnected = true;
  }
  const safeName = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-");
  const task = sdk.uploadBytesResumable(sdk.ref(storage, `media/${folder}/${crypto.randomUUID()}-${safeName}`), file, {
    contentType: file.type,
    cacheControl: "public, max-age=31536000, immutable",
  });
  await new Promise<void>((resolve, reject) =>
    task.on("state_changed", (s) => onProgress(Math.round((s.bytesTransferred / s.totalBytes) * 100)), reject, () => resolve()),
  );
  return sdk.getDownloadURL(task.snapshot.ref);
}
let emulatorConnected = false;
