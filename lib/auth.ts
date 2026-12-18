<<<<<<< HEAD
import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@/lib/wallet-types";

export async function getCurrentUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error && error.name !== "AuthSessionMissingError") throw error;

  const authUser = data.user;
  if (!authUser || !authUser.email_confirmed_at) return null;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, email, role, usdt_balance")
    .eq("id", authUser.id)
    .maybeSingle();
  if (profileError) throw profileError;
  if (!profile) return null;

  const role: UserRole = profile.role === "ADMIN" ? "ADMIN" : "USER";
  return {
    id: profile.id,
    email: profile.email,
    role,
    usdtBalance: profile.usdt_balance,
  };
}
=======
import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@/lib/wallet-types";

export async function getCurrentUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error && error.name !== "AuthSessionMissingError") throw error;

  const authUser = data.user;
  if (!authUser || !authUser.email_confirmed_at) return null;

  const { data: assurance, error: assuranceError } =
    await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assuranceError) throw assuranceError;
  if (assurance.nextLevel === "aal2" && assurance.currentLevel !== "aal2") return null;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, email, role, usdt_balance")
    .eq("id", authUser.id)
    .maybeSingle();
  if (profileError) throw profileError;
  if (!profile) return null;

  const role: UserRole = profile.role === "ADMIN" ? "ADMIN" : "USER";
  return {
    id: profile.id,
    email: profile.email,
    role,
    usdtBalance: profile.usdt_balance,
    phone: authUser.phone ?? null,
    phoneConfirmedAt: authUser.phone_confirmed_at ?? null,
    pendingPhone: authUser.new_phone ?? null,
  };
}
>>>>>>> b921e59 (Sync NextGenPay updates for Vercel deployment)
