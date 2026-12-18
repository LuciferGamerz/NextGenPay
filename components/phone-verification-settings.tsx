"use client";

import { useEffect, useState } from "react";
import { LoaderCircle, Smartphone } from "lucide-react";
import type { FormEvent } from "react";

type PhoneStatus = {
  phone: string | null;
  phoneConfirmedAt: string | null;
  pendingPhone: string | null;
};

export function PhoneVerificationSettings() {
  const [status, setStatus] = useState<PhoneStatus | null>(null);
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [whatsappConsent, setWhatsappConsent] = useState(false);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadStatus() {
    try {
      const response = await fetch("/api/auth/phone/status", { cache: "no-store" });
      const result = await response.json();
      if (response.status === 401) {
        setSignedIn(false);
        setStatus(null);
        return;
      }
      if (!response.ok) throw new Error(result.error ?? "Unable to load mobile verification.");
      setSignedIn(true);
      setStatus(result as PhoneStatus);
      setPhone(result.pendingPhone ?? "");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load mobile verification.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadStatus();
  }, []);

  async function sendCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch("/api/auth/phone/send", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ phone: phone.trim(), whatsappConsent }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Unable to send a verification code.");
      setStatus((current) => current ? { ...current, pendingPhone: result.pendingPhone } : current);
      setPhone(result.pendingPhone);
      setCode("");
      setWhatsappConsent(false);
      setMessage(result.message);
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "Unable to send a verification code.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!status?.pendingPhone) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch("/api/auth/phone/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ phone: status.pendingPhone, code }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Unable to verify the mobile number.");
      setStatus(result as PhoneStatus);
      setPhone("");
      setCode("");
      setMessage(result.message);
    } catch (verifyError) {
      setError(verifyError instanceof Error ? verifyError.message : "Unable to verify the mobile number.");
    } finally {
      setBusy(false);
    }
  }

  const hasPendingCode = Boolean(status?.pendingPhone && status.pendingPhone === phone);

  return (
    <section className="mt-6 border-t border-line pt-5" aria-labelledby="phone-settings-heading">
      <div className="mb-4 flex items-center gap-2">
        <Smartphone size={17} className="text-[#c8aa68]" />
        <h3 id="phone-settings-heading" className="text-sm font-semibold">Mobile verification</h3>
      </div>
      {signedIn === false ? (
        <p className="text-xs leading-5 text-[#8d877c]">Sign in with a verified account to verify a mobile number.</p>
      ) : loading ? (
        <p className="flex items-center gap-2 text-xs text-[#8d877c]"><LoaderCircle size={14} className="animate-spin" /> Loading mobile verification…</p>
      ) : !status ? (
        <p className="text-xs leading-5 text-[#8d877c]">Mobile verification settings could not be loaded.</p>
      ) : (
        <div className="space-y-4 rounded-xl border border-line bg-[#111214] p-4">
          {status?.phoneConfirmedAt && status.phone && (
            <p className="text-xs leading-5 text-[#9cdbb4]">Verified mobile: {status.phone}</p>
          )}
          <form onSubmit={sendCode} className="space-y-3">
            <div>
              <label htmlFor="mobile-number" className="block text-xs font-semibold text-[#c7c1b5]">Mobile number</label>
              <p className="mt-1 text-xs leading-5 text-[#8d877c]">Use international format, for example +919876543210.</p>
            </div>
            <input id="mobile-number" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(event) => {
              setPhone(event.target.value);
              setWhatsappConsent(false);
            }} pattern="\+[1-9][0-9]{7,14}" maxLength={16} required placeholder="+919876543210" className="w-full rounded-lg border border-line bg-[#0b0c0d] px-3 py-2 text-sm" />
            <label htmlFor="whatsapp-consent" className="flex items-start gap-2 text-xs leading-5 text-[#a39b8e]">
              <input id="whatsapp-consent" type="checkbox" checked={whatsappConsent} onChange={(event) => setWhatsappConsent(event.target.checked)} required className="mt-1 accent-[#c8aa68]" />
              <span>I agree to receive a one-time verification code from NextGenPay through WhatsApp at this number.</span>
            </label>
            <button type="submit" disabled={busy} className="primary-btn text-xs disabled:opacity-50">
              {busy ? "Sending…" : hasPendingCode ? "Resend WhatsApp code" : status?.phoneConfirmedAt ? "Verify new number" : "Send WhatsApp code"}
            </button>
          </form>
          {hasPendingCode && (
            <form onSubmit={verifyCode} className="space-y-3 border-t border-line pt-4">
              <p className="text-xs leading-5 text-[#a39b8e]">Enter the WhatsApp code sent to {status?.pendingPhone}.</p>
              <label htmlFor="mobile-verification-code" className="block text-xs font-semibold text-[#c7c1b5]">Verification code</label>
              <input id="mobile-verification-code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,10}" minLength={6} maxLength={10} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 10))} required className="w-full rounded-lg border border-line bg-[#0b0c0d] px-3 py-2 text-sm tracking-[.2em]" />
              <button type="submit" disabled={busy} className="primary-btn text-xs disabled:opacity-50">{busy ? "Verifying…" : "Verify mobile number"}</button>
            </form>
          )}
          <p className="text-xs leading-5 text-[#8d877c]">This confirms control of the number only. The app continues to sign in with email and password; mobile verification is not a second factor. The current verified number stays active until a new number is confirmed.</p>
        </div>
      )}
      {message && <p role="status" className="mt-3 text-xs leading-5 text-[#9cdbb4]">{message}</p>}
      {error && <p role="alert" className="mt-3 text-xs leading-5 text-[#f0a5a0]">{error}</p>}
    </section>
  );
}
