"use client";

import { useState } from "react";
import Link from "next/link";
import type { FormEvent } from "react";

export function PasswordResetForm() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setError(null);
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/auth/password-reset/complete", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Unable to update password.");
      setMessage(result.message);
      setPassword("");
      setConfirmPassword("");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to update password.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <form className="space-y-4" onSubmit={submit}>
        <div>
          <label className="block text-xs font-semibold text-[#c7c1b5]" htmlFor="new-password">New password</label>
          <input id="new-password" type="password" autoComplete="new-password" required minLength={12} maxLength={72} value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 w-full rounded-lg border border-line bg-[#111214] px-3 py-3 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#c7c1b5]" htmlFor="confirm-password">Confirm new password</label>
          <input id="confirm-password" type="password" autoComplete="new-password" required minLength={12} maxLength={72} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="mt-2 w-full rounded-lg border border-line bg-[#111214] px-3 py-3 text-sm" />
        </div>
        <p className="text-xs leading-5 text-[#a39b8e]">Use at least 12 characters. If MFA is enabled, you will still need your authenticator code to sign in.</p>
        <button type="submit" disabled={busy} className="primary-btn w-full text-sm disabled:opacity-50">{busy ? "Updating…" : "Update password"}</button>
      </form>
      {message && <p role="status" className="mt-4 rounded-lg border border-[#355a46] bg-[#15251c] p-3 text-sm leading-6 text-[#9cdbb4]">{message} <Link href="/login" className="font-semibold underline">Go to sign in</Link>.</p>}
      {error && <p role="alert" className="mt-4 rounded-lg border border-[#68413d] bg-[#281817] p-3 text-sm leading-6 text-[#f0a5a0]">{error}</p>}
    </>
  );
}
