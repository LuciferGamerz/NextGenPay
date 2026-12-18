import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Sign in to manage account security." }, { status: 401 });

    const supabase = await createClient();
    const { data, error } = await supabase.auth.mfa.listFactors();
    if (error) throw error;

    const verifiedFactor = data.totp[0];
    const pendingFactor = data.all.find((factor) => factor.factor_type === "totp" && factor.status === "unverified");
    return NextResponse.json({
      enabled: Boolean(verifiedFactor),
      factorId: verifiedFactor?.id ?? null,
      pendingFactorId: pendingFactor?.id ?? null,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Supabase MFA status lookup failed:", error);
    return NextResponse.json({ error: "Account security is temporarily unavailable." }, { status: 503 });
  }
}
