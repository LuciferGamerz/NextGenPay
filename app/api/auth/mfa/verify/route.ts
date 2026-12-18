import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, requireSameOrigin } from "@/lib/http-security";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  code: z.string().regex(/^\d{6}$/),
  factorId: z.string().uuid().optional(),
});

export async function POST(request: Request) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("Enter the six-digit code from your authenticator app.");

  try {
    const supabase = await createClient();
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError) throw userError;
    if (!userData.user || !userData.user.email_confirmed_at) {
      return apiError("Sign in with a verified account before entering an authenticator code.", 401);
    }

    const { data: factors, error: factorsError } = await supabase.auth.mfa.listFactors();
    if (factorsError) throw factorsError;
    const factor = parsed.data.factorId
      ? factors.all.find((item) => item.id === parsed.data.factorId && item.factor_type === "totp")
      : factors.totp[0];
    if (!factor) return apiError("No matching authenticator setup was found.", 400);

    const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({
      factorId: factor.id,
    });
    if (challengeError) throw challengeError;

    const { error: verifyError } = await supabase.auth.mfa.verify({
      factorId: factor.id,
      challengeId: challenge.id,
      code: parsed.data.code,
    });
    if (verifyError) return apiError("The authenticator code is invalid or expired.", 400);

    return NextResponse.json({ message: "Authenticator code verified." }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Supabase MFA verification failed:", error);
    return apiError("Unable to verify the authenticator code right now.", 503);
  }
}
