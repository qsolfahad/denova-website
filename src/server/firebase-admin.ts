import "server-only";
import { applicationDefault, cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

const env = process.env;
const usingEmulator = Boolean(env.FIRESTORE_EMULATOR_HOST);

/** True once server credentials (or the emulators) are set. Nothing pretends to work without them. */
export const isBackendConfigured = () =>
  Boolean(
    env.FIREBASE_PROJECT_ID &&
      (usingEmulator || env.FIREBASE_USE_ADC === "true" || (env.FIREBASE_CLIENT_EMAIL && env.FIREBASE_PRIVATE_KEY)),
  );

function app(): App {
  const existing = getApps()[0];
  if (existing) return existing;
  const projectId = env.FIREBASE_PROJECT_ID;
  if (usingEmulator) return initializeApp({ projectId });
  if (env.FIREBASE_USE_ADC === "true") return initializeApp({ projectId, credential: applicationDefault() });
  return initializeApp({
    projectId,
    credential: cert({
      projectId,
      clientEmail: env.FIREBASE_CLIENT_EMAIL,
      // Hosting dashboards store the key on one line with literal "\n" sequences.
      privateKey: env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    }),
  });
}

export const db = (): Firestore => getFirestore(app());
export const adminAuth = () => getAuth(app());
