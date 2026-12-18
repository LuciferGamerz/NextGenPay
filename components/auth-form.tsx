<<<<<<< HEAD
"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import type { FormEvent } from "react";

export function AuthForm() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      const response = await fetch(`/api/auth/${mode === "login" ? "login" : "register"}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Account request failed.");
      if (mode === "register") {
        setMessage(result.message);
        setPassword("");
      } else {
        window.location.assign("/wallet");
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Account request failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <form className="space-y-4" onSubmit={submit}>
        <label className="block text-xs font-semibold text-[#c7c1b5]" htmlFor="account-email">Email</label>
        <input id="account-email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-lg border border-line bg-[#111214] px-3 py-3 text-sm" />
        <label className="block text-xs font-semibold text-[#c7c1b5]" htmlFor="account-password">Password</label>
        <input id="account-password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={mode === "login" ? 1 : 12} maxLength={72} value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-lg border border-line bg-[#111214] px-3 py-3 text-sm" />
        {mode === "register" && <p className="text-xs leading-5 text-[#a39b8e]">Use at least 12 characters. You must verify your email before signing in.</p>}
        <button type="submit" disabled={busy} className="primary-btn flex w-full items-center justify-center gap-2 text-sm disabled:opacity-50">
          {busy && <LoaderCircle size={15} className="animate-spin" />}
          {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
        </button>
      </form>
      <button type="button" className="mt-4 text-xs font-semibold text-[#e5c869] underline" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(null); setMessage(null); }}>
        {mode === "login" ? "Need an account? Create one" : "Already registered? Sign in"}
      </button>
      {message && <p role="status" className="mt-4 rounded-lg border border-[#355a46] bg-[#15251c] p-3 text-sm leading-6 text-[#9cdbb4]">{message}</p>}
      {error && <p role="alert" className="mt-4 rounded-lg border border-[#68413d] bg-[#281817] p-3 text-sm leading-6 text-[#f0a5a0]">{error}</p>}
    </>
  );
}
=======
"use client";

import { useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";
import type { FormEvent } from "react";

export function AuthForm() {
  const [mode, setMode] = useState<"login" | "register" | "recover" | "mfa">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("verified") === "1") {
      setMessage("Email verified. You can now sign in.");
    } else if (params.get("error") === "verification-failed") {
      setError("That verification link is invalid or has expired. Request a new email and try again.");
    } else if (params.get("error") === "invalid-verification-link") {
      setError("That verification link is invalid. Request a new email and try again.");
    }
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      const endpoint = mode === "register"
        ? "/api/auth/register"
        : mode === "recover"
          ? "/api/auth/password-reset/request"
          : mode === "mfa"
            ? "/api/auth/mfa/verify"
            : "/api/auth/login";
      const body = mode === "register" || mode === "login"
        ? { email, password }
        : mode === "mfa"
          ? { code }
          : { email };
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Account request failed.");
      if (mode === "register") {
        setMessage(result.message);
        setPassword("");
      } else if (mode === "recover") {
        setMessage(result.message);
      } else if (mode === "mfa") {
        window.location.assign("/wallet");
      } else {
        if (result.mfaRequired) {
          setMode("mfa");
          setPassword("");
          setMessage("Enter the code from your authenticator app to finish signing in.");
        } else {
          window.location.assign("/wallet");
        }
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Account request failed.");
    } finally {
      setBusy(false);
    }
  }

  async function resendVerification() {
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      const response = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Unable to resend verification email.");
      setMessage(result.message);
    } catch (resendError) {
      setError(resendError instanceof Error ? resendError.message : "Unable to resend verification email.");
    } finally {
      setBusy(false);
    }
  }

  async function cancelMfaSignIn() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Unable to cancel sign-in. Try again.");
      setMode("login");
      setCode("");
      setMessage(null);
    } catch (cancelError) {
      setError(cancelError instanceof Error ? cancelError.message : "Unable to cancel sign-in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <form className="space-y-4" onSubmit={submit}>
        {mode !== "mfa" && (
          <>
            <label className="block text-xs font-semibold text-[#c7c1b5]" htmlFor="account-email">Email</label>
            <input id="account-email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-lg border border-line bg-[#111214] px-3 py-3 text-sm" />
          </>
        )}
        {(mode === "login" || mode === "register") && (
          <>
            <label className="block text-xs font-semibold text-[#c7c1b5]" htmlFor="account-password">Password</label>
            <input id="account-password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={mode === "login" ? 1 : 12} maxLength={72} value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-lg border border-line bg-[#111214] px-3 py-3 text-sm" />
          </>
        )}
        {mode === "mfa" && (
          <>
            <label className="block text-xs font-semibold text-[#c7c1b5]" htmlFor="account-mfa-code">Authenticator code</label>
            <input id="account-mfa-code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required minLength={6} maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} className="w-full rounded-lg border border-line bg-[#111214] px-3 py-3 text-sm tracking-[.25em]" />
          </>
        )}
        {mode === "register" && <p className="text-xs leading-5 text-[#a39b8e]">Use at least 12 characters. You must verify your email before signing in.</p>}
        {mode === "recover" && <p className="text-xs leading-5 text-[#a39b8e]">If an account exists for this address, we&apos;ll email a password reset link.</p>}
        {mode === "mfa" && <p className="text-xs leading-5 text-[#a39b8e]">Enter the current six-digit code from your authenticator app.</p>}
        <button type="submit" disabled={busy} className="primary-btn flex w-full items-center justify-center gap-2 text-sm disabled:opacity-50">
          {busy && <LoaderCircle size={15} className="animate-spin" />}
          {busy ? "Please wait…" : mode === "login" ? "Sign in" : mode === "register" ? "Create account" : mode === "recover" ? "Send reset link" : "Verify and sign in"}
        </button>
      </form>
      {mode === "login" && (
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold text-[#e5c869]">
          <button type="button" className="underline" onClick={() => { setMode("register"); setError(null); setMessage(null); }}>Need an account? Create one</button>
          <button type="button" className="underline" onClick={() => { setMode("recover"); setError(null); setMessage(null); }}>Forgot password?</button>
          <button type="button" disabled={busy || !email} className="underline disabled:opacity-50" onClick={resendVerification}>Resend verification email</button>
        </div>
      )}
      {mode === "register" && <button type="button" className="mt-4 text-xs font-semibold text-[#e5c869] underline" onClick={() => { setMode("login"); setError(null); setMessage(null); }}>Already registered? Sign in</button>}
      {mode === "recover" && <button type="button" className="mt-4 text-xs font-semibold text-[#e5c869] underline" onClick={() => { setMode("login"); setError(null); setMessage(null); }}>Back to sign in</button>}
      {mode === "mfa" && <button type="button" disabled={busy} className="mt-4 text-xs font-semibold text-[#e5c869] underline disabled:opacity-50" onClick={cancelMfaSignIn}>Cancel sign-in</button>}
      {message && <p role="status" className="mt-4 rounded-lg border border-[#355a46] bg-[#15251c] p-3 text-sm leading-6 text-[#9cdbb4]">{message}</p>}
      {error && <p role="alert" className="mt-4 rounded-lg border border-[#68413d] bg-[#281817] p-3 text-sm leading-6 text-[#f0a5a0]">{error}</p>}
    </>
  );
}
>>>>>>> b921e59 (Sync NextGenPay updates for Vercel deployment)
