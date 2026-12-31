import { config } from "dotenv";
import { applicationDefault, cert, initializeApp } from "firebase-admin/app";

/** Loads .env.local and starts the Admin SDK for command-line scripts. */
config({ path: ".env.local", quiet: true });
const { FIREBASE_PROJECT_ID: projectId, FIREBASE_CLIENT_EMAIL: clientEmail, FIREBASE_PRIVATE_KEY: key } = process.env;

if (!projectId) {
  console.error("FIREBASE_PROJECT_ID is missing. Copy .env.example to .env.local and fill it in first.");
  process.exit(1);
}
if (process.env.FIRESTORE_EMULATOR_HOST) initializeApp({ projectId });
else if (process.env.FIREBASE_USE_ADC === "true") initializeApp({ projectId, credential: applicationDefault() });
else if (clientEmail && key) initializeApp({ projectId, credential: cert({ projectId, clientEmail, privateKey: key.replace(/\\n/g, "\n") }) });
else {
  console.error("FIREBASE_CLIENT_EMAIL or FIREBASE_PRIVATE_KEY is missing in .env.local.");
  process.exit(1);
}
