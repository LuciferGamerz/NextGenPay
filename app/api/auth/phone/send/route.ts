import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { apiError, requireSameOrigin } from "@/lib/http-security";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  phone: z.string().regex(/^\+[1-9]\d{7,14}$/, "Enter a phone number in international E.164 format."),
  whatsappConsent: z.literal(true),
});

export async function POST(request: Request) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const missingConsent = parsed.error.issues.some((issue) => issue.path[0] === "whatsappConsent");
    return apiError(missingConsent
      ? "Confirm that you agree to receive a WhatsApp verification code."
      : "Enter a valid phone number in international format, such as +919876543210.");
  }

  try {
    const user = await getCurrentUser();
    if (!user) return apiError("Sign in with a verified account to verify a mobile number.", 401);
    if (user.phoneConfirmedAt && user.phone === parsed.data.phone) {
      return apiError("This mobile number is already verified.", 409);
    }

    const supabase = await createClient();
    const { error } = user.pendingPhone === parsed.data.phone
      ? await supabase.auth.resend({ type: "phone_change", phone: parsed.data.phone })
      : await supabase.auth.updateUser({ phone: parsed.data.phone });
    if (error) {
      if (error.status === 429) return apiError("Too many WhatsApp code requests. Try again shortly.", 429);
      if (error.status === 0 || (error.status !== undefined && error.status >= 500)) {
        console.error("Supabase phone verification messaging hook failed:", { status: error.status, code: error.code });
        return apiError("WhatsApp verification is unavailable. Check the Supabase hook and Meta setup.", 503);
      }
      console.warn("Supabase phone verification request rejected:", { status: error.status, code: error.code });
      return apiError("Supabase rejected the request. Check the number, WhatsApp hook setup, and whether the number is already linked to another account.", 400);
    }

    return NextResponse.json({
      message: "A WhatsApp verification code was sent to the requested mobile number.",
      pendingPhone: parsed.data.phone,
    }, { status: 202, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Supabase phone verification request failed:", error);
    return apiError("Unable to send a mobile verification code right now.", 503);
  }
}
