import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { apiError, requireSameOrigin } from "@/lib/http-security";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  factorId: z.string().uuid(),
});

export async function POST(request: Request) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("Choose a valid authenticator to remove.");

  try {
    const supabase = await createClient();
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError) throw userError;
    if (!userData.user || !userData.user.email_confirmed_at) {
      return apiError("Sign in with a verified account to manage MFA.", 401);
    }

    const { data: factors, error: factorsError } = await supabase.auth.mfa.listFactors();
    if (factorsError) throw factorsError;
    const factor = factors.all.find(
      (item) => item.id === parsed.data.factorId && item.factor_type === "totp"
    );
    if (!factor) return apiError("That authenticator is not linked to this account.", 404);

    if (factor.status === "verified") {
      const user = await getCurrentUser();
      if (!user) return apiError("Complete an authenticator challenge before disabling MFA.", 403);
    }

    const { error } = await supabase.auth.mfa.unenroll({ factorId: factor.id });
    if (error) throw error;

    return NextResponse.json({ message: "Authenticator removed." });
  } catch (error) {
    console.error("Supabase MFA unenrollment failed:", error);
    return apiError("Unable to remove the authenticator right now.", 503);
  }
}
