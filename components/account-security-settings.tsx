"use client";

import { useEffect, useState } from "react";
import { LoaderCircle, ShieldCheck } from "lucide-react";
import type { FormEvent } from "react";

type MfaStatus = {
  enabled: boolean;
  factorId: string | null;
  pendingFactorId: string | null;
};

type Enrollment = {
  factorId: string;
  qrCode: string;
  secret: string;
};

export function AccountSecuritySettings() {
  const [status, setStatus] = useState<MfaStatus | null>(null);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadStatus() {
    try {
      const response = await fetch("/api/auth/mfa/status", { cache: "no-store" });
      const result = await response.json();
      if (response.status === 401) {
        setSignedIn(false);
        setStatus(null);
        return;
      }
      if (!response.ok) throw new Error(result.error ?? "Unable to load account security.");
      setSignedIn(true);
      setStatus(result as MfaStatus);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load account security.");
    }
  }

  useEffect(() => {
    void loadStatus();
  }, []);

  async function beginEnrollment() {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch("/api/auth/mfa/enroll", { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Unable to start authenticator setup.");
      setEnrollment(result as Enrollment);
      setCode("");
    } catch (enrollError) {
      setError(enrollError instanceof Error ? enrollError.message : "Unable to start authenticator setup.");
      await loadStatus();
    } finally {
      setBusy(false);
    }
  }

  async function verifyEnrollment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!enrollment) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch("/api/auth/mfa/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ factorId: enrollment.factorId, code }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Unable to verify authenticator.");
      setEnrollment(null);
      setCode("");
      setMessage("Authenticator MFA is enabled for this account.");
      await loadStatus();
    } catch (verifyError) {
      setError(verifyError instanceof Error ? verifyError.message : "Unable to verify authenticator.");
    } finally {
      setBusy(false);
    }
  }

  async function removeFactor(factorId: string, isEnabled: boolean) {
    if (isEnabled && !window.confirm("Disable authenticator MFA for this account?")) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch("/api/auth/mfa/unenroll", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ factorId }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Unable to remove authenticator.");
      setEnrollment(null);
      setMessage(isEnabled ? "Authenticator MFA is disabled." : "Unfinished authenticator setup removed.");
      await loadStatus();
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : "Unable to remove authenticator.");
    } finally {
      setBusy(false);
    }
  }

  const qrImage = enrollment
    ? enrollment.qrCode.startsWith("data:")
      ? enrollment.qrCode
      : `data:image/svg+xml;charset=utf-8,${encodeURIComponent(enrollment.qrCode)}`
    : null;
  const activeFactorId = status?.enabled ? status.factorId : null;
  const pendingFactorId = status?.pendingFactorId ?? null;

  return (
    <section className="mt-6 border-t border-line pt-5" aria-labelledby="mfa-settings-heading">
      <div className="mb-4 flex items-center gap-2">
        <ShieldCheck size={17} className="text-[#c8aa68]" />
        <h3 id="mfa-settings-heading" className="text-sm font-semibold">Authenticator app</h3>
      </div>
      {signedIn === false ? (
        <p className="text-xs leading-5 text-[#8d877c]">Sign in with a verified account to manage authenticator MFA.</p>
      ) : signedIn === null ? (
        <p className="flex items-center gap-2 text-xs text-[#8d877c]"><LoaderCircle size={14} className="animate-spin" /> Loading account security…</p>
      ) : enrollment ? (
        <div className="rounded-xl border border-line bg-[#111214] p-4">
          <p className="text-xs leading-5 text-[#a39b8e]">Scan this QR code with an authenticator app, then enter its six-digit code to finish setup.</p>
          {qrImage && <img src={qrImage} alt="Authenticator setup QR code" className="my-4 h-40 w-40 rounded-lg bg-white p-2" />}
          <label htmlFor="mfa-secret" className="block text-xs font-semibold text-[#c7c1b5]">Setup key</label>
          <code id="mfa-secret" className="mt-1 block break-all rounded-lg bg-[#0b0c0d] p-3 text-xs text-[#e5c869]">{enrollment.secret}</code>
          <form className="mt-4 flex flex-wrap gap-2" onSubmit={verifyEnrollment}>
            <label className="sr-only" htmlFor="mfa-enrollment-code">Six-digit authenticator code</label>
            <input id="mfa-enrollment-code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required minLength={6} maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} className="min-w-0 flex-1 rounded-lg border border-line bg-[#111214] px-3 py-2 text-sm tracking-[.25em]" />
            <button type="submit" disabled={busy} className="primary-btn text-xs disabled:opacity-50">{busy ? "Verifying…" : "Enable MFA"}</button>
          </form>
          <button type="button" disabled={busy} onClick={() => removeFactor(enrollment.factorId, false)} className="mt-3 text-xs font-semibold text-[#aaa294] underline disabled:opacity-50">Cancel setup</button>
        </div>
      ) : activeFactorId ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#355a46] bg-[#15251c] p-4">
          <p className="text-xs leading-5 text-[#9cdbb4]">Authenticator MFA is enabled. You will need a code each time you sign in.</p>
          <button type="button" disabled={busy} onClick={() => removeFactor(activeFactorId, true)} className="text-xs font-semibold text-[#f0a5a0] underline disabled:opacity-50">Disable MFA</button>
        </div>
      ) : pendingFactorId ? (
        <div className="rounded-xl border border-[#51452a] bg-[#241f13] p-4">
          <p className="text-xs leading-5 text-[#d4c9a8]">An unfinished authenticator setup is linked to this account.</p>
          <button type="button" disabled={busy} onClick={() => removeFactor(pendingFactorId, false)} className="mt-2 text-xs font-semibold text-[#e5c869] underline disabled:opacity-50">Remove unfinished setup</button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-[#111214] p-4">
          <p className="max-w-xl text-xs leading-5 text-[#a39b8e]">Add a TOTP authenticator for an extra sign-in factor. MFA is optional, but once enabled it is required at every sign-in.</p>
          <button type="button" disabled={busy} onClick={beginEnrollment} className="primary-btn text-xs disabled:opacity-50">{busy ? "Starting…" : "Set up MFA"}</button>
        </div>
      )}
      {message && <p role="status" className="mt-3 text-xs leading-5 text-[#9cdbb4]">{message}</p>}
      {error && <p role="alert" className="mt-3 text-xs leading-5 text-[#f0a5a0]">{error}</p>}
    </section>
  );
}
