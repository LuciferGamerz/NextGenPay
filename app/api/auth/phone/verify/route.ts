import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { apiError, requireSameOrigin } from "@/lib/http-security";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  phone: z.string().regex(/^\+[1-9]\d{7,14}$/),
  code: z.string().regex(/^\d{6,10}$/),
});

export async function POST(request: Request) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("Enter the phone number and verification code from WhatsApp.");

  try {
    const user = await getCurrentUser();
    if (!user) return apiError("Sign in with a verified account to verify a mobile number.", 401);
    if (user.pendingPhone !== parsed.data.phone) {
      return apiError("There is no pending verification for this number. Request a new code.", 409);
    }

    const supabase = await createClient();
    const { data, error } = await supabase.auth.verifyOtp({
      phone: parsed.data.phone,
      token: parsed.data.code,
      type: "phone_change",
    });
    if (error) {
      if (error.status === 429) return apiError("Too many verification attempts. Try again shortly.", 429);
      if (error.code === "otp_expired") return apiError("This code has expired. Request a new one.", 400);
      return apiError("The verification code is invalid or expired.", 400);
    }
    if (!data.user?.phone_confirmed_at || data.user.phone !== parsed.data.phone) {
      console.error("Supabase phone verification returned an unexpected user state.");
      return apiError("The mobile number could not be confirmed. Request a new code and try again.", 503);
    }

    return NextResponse.json({
      message: "Mobile number verified.",
      phone: data.user.phone,
      phoneConfirmedAt: data.user.phone_confirmed_at,
      pendingPhone: data.user.new_phone ?? null,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Supabase phone verification failed:", error);
    return apiError("Unable to verify the mobile number right now.", 503);
  }
}
