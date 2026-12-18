import Link from "next/link";
import { ArrowLeft, KeyRound } from "lucide-react";
import { PasswordResetForm } from "@/components/password-reset-form";

export default function PasswordResetPage() {
  return (
    <div className="page-wrap flex min-h-[calc(100vh-72px)] items-center justify-center">
      <section className="panel w-full max-w-[480px] overflow-hidden">
        <div className="h-1 bg-gradient-to-r from-[#a87949] via-[#dfbd78] to-[#f1dda9]" />
        <div className="p-6 sm:p-8">
          <Link href="/login" className="mb-8 inline-flex items-center gap-2 text-xs font-semibold text-[#8d9b94] hover:text-white">
            <ArrowLeft size={14} /> Back to sign in
          </Link>
          <div className="mb-6">
            <div className="mb-4 grid h-11 w-11 place-items-center rounded-xl border border-[#51452a] bg-[#241f13] text-[#e5c869]"><KeyRound size={20} /></div>
            <p className="eyebrow mb-2">Account recovery</p>
            <h1 className="text-2xl font-bold tracking-tight">Choose a new password</h1>
            <p className="mt-2 text-sm leading-relaxed text-[#a39b8e]">Open this page from the password reset email before submitting a new password.</p>
          </div>
          <PasswordResetForm />
        </div>
      </section>
    </div>
  );
}
