"use client";
import { useState } from "react";
import { getClientAuth, isAuthConfigured, isGoogleLoginEnabled } from "@/lib/firebase-client";
import { Field, Notice } from "./form";
import { useAuth } from "./providers";

type Mode = "signin" | "register" | "reset";
const copy: Record<Mode, { title: string; button: string; busy: string }> = {
  signin: { title: "Sign in", button: "Sign in", busy: "Signing in" },
  register: { title: "Create an account", button: "Create account", busy: "Creating account" },
  reset: { title: "Reset your password", button: "Send reset link", busy: "Sending" },
};

function authMessage(error: unknown): string {
  const code = (error as { code?: string }).code ?? "";
  const known: Record<string, string> = {
    "auth/invalid-credential": "That email and password don’t match. Try again or reset your password.",
    "auth/wrong-password": "That email and password don’t match. Try again or reset your password.",
    "auth/user-not-found": "That email and password don’t match. Try again or reset your password.",
    "auth/email-already-in-use": "An account with this email already exists. Sign in instead.",
    "auth/weak-password": "Use at least 8 characters for your password.",
    "auth/password-does-not-meet-requirements": "Choose a stronger password, with letters and numbers.",
    "auth/too-many-requests": "Too many attempts. Wait a few minutes, then try again.",
    "auth/network-request-failed": "No connection. Check your internet and try again.",
    "auth/popup-blocked": "Your browser blocked the Google window. Allow pop-ups and try again.",
    "auth/user-disabled": "This account has been turned off. Contact us for help.",
    "auth/operation-not-allowed": "This way of signing in is not switched on for the shop yet.",
  };
  return known[code] ?? "We couldn’t sign you in. Try again in a moment.";
}

export function AuthForm({ allowRegister = true }: { allowRegister?: boolean }) {
  const { refresh } = useAuth();
  const [mode, setMode] = useState<Mode>("signin");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const text = copy[mode];
  const change = (next: Mode) => {
    setMode(next);
    setErrors({});
    setProblem("");
    setSent(false);
  };

  if (!isAuthConfigured)
    return <Notice tone="info">Accounts are not open yet. The shop has to be connected to Firebase first.</Notice>;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const [name, email, password] = ["name", "email", "password"].map((k) => String(data.get(k) ?? ""));
    const found: Record<string, string> = {};
    if (mode === "register" && !name.trim()) found.name = "Enter your name";
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) found.email = "Enter a valid email address";
    if (mode !== "reset" && !password) found.password = "Enter your password";
    if (mode === "register" && password && password.length < 8) found.password = "Use at least 8 characters";
    setErrors(found);
    setProblem("");
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const [auth, sdk] = await Promise.all([getClientAuth(), import("firebase/auth")]);
      if (mode === "signin") await sdk.signInWithEmailAndPassword(auth, email.trim(), password);
      if (mode === "register") {
        const { user } = await sdk.createUserWithEmailAndPassword(auth, email.trim(), password);
        await sdk.updateProfile(user, { displayName: name.trim() });
        await sdk.sendEmailVerification(user).catch(() => {}); // can be sent again from the account page
        await refresh();
      }
      if (mode === "reset") {
        // The same reply whether or not the address has an account.
        await sdk.sendPasswordResetEmail(auth, email.trim()).catch((err) => {
          if (err.code !== "auth/user-not-found") throw err;
        });
        setSent(true);
      }
    } catch (error) {
      setProblem(authMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setProblem("");
    try {
      const [auth, sdk] = await Promise.all([getClientAuth(), import("firebase/auth")]);
      await sdk.signInWithPopup(auth, new sdk.GoogleAuthProvider());
    } catch (error) {
      if (!["auth/popup-closed-by-user", "auth/cancelled-popup-request"].includes((error as { code?: string }).code ?? "")) setProblem(authMessage(error));
    }
  }

  return (
    <div className="max-w-md">
      <h1 className="display-lg">{text.title}</h1>
      {mode === "reset" && <p className="mt-4">We will email you a link to choose a new password.</p>}
      {sent ? (
        <div className="mt-8"><Notice tone="ok">If that address has an account, a reset link is on its way. Check your spam folder too.</Notice></div>
      ) : (
        <form key={mode} noValidate onSubmit={submit} className="mt-8 space-y-5">
          {mode === "register" && <Field label="Name" name="name" autoComplete="name" error={errors.name} />}
          <Field label="Email address" name="email" type="email" autoComplete="email" error={errors.email} />
          {mode !== "reset" && <Field label="Password" name="password" type="password" autoComplete={mode === "register" ? "new-password" : "current-password"} error={errors.password} hint={mode === "register" ? "At least 8 characters." : undefined} />}
          {problem && <Notice tone="error">{problem}</Notice>}
          <button className="btn btn-ink w-full" disabled={busy}>{busy ? text.busy : text.button}</button>
        </form>
      )}
      {mode !== "reset" && isGoogleLoginEnabled && <button className="btn btn-line-ink mt-3 w-full" onClick={() => void google()}>Continue with Google</button>}
      <div className="mt-6 flex flex-wrap gap-x-7">
        {mode !== "signin" && <button className="link min-h-11" onClick={() => change("signin")}>Sign in instead</button>}
        {mode === "signin" && allowRegister && <button className="link min-h-11" onClick={() => change("register")}>Create an account</button>}
        {mode === "signin" && <button className="link min-h-11" onClick={() => change("reset")}>Forgot your password?</button>}
      </div>
    </div>
  );
}
