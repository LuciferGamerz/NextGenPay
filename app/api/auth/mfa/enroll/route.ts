import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { apiError, requireSameOrigin } from "@/lib/http-security";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;

  try {
    const user = await getCurrentUser();
    if (!user) return apiError("Sign in with a verified account to enable MFA.", 401);

    const supabase = await createClient();
    const { data: factors, error: factorsError } = await supabase.auth.mfa.listFactors();
    if (factorsError) throw factorsError;
    if (factors.totp.length > 0) return apiError("Authenticator MFA is already enabled.", 409);
    if (factors.all.some((factor) => factor.factor_type === "totp" && factor.status === "unverified")) {
      return apiError("An unfinished authenticator setup exists. Remove it before starting again.", 409);
    }

    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: "NextGenPay authenticator",
    });
    if (error) throw error;

    return NextResponse.json({
      factorId: data.id,
      qrCode: data.totp.qr_code,
      secret: data.totp.secret,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Supabase MFA enrollment failed:", error);
    return apiError("Unable to start authenticator setup right now.", 503);
  }
}
