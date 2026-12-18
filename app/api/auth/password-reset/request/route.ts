import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { apiError, requireSameOrigin } from "@/lib/http-security";

const schema = z.object({
  email: z.string().trim().email().max(254),
});

export async function POST(request: Request) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("Enter a valid email address.");

  const appOrigin = process.env.APP_ORIGIN;
  if (!appOrigin) return apiError("Password recovery is not configured.", 503);

  try {
    const redirectTo = new URL("/auth/confirm?next=/account/password-reset", appOrigin).toString();
    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(
      parsed.data.email.toLowerCase(),
      { redirectTo }
    );

    if (error) {
      if (error.status === 429) return apiError("Too many reset requests. Try again shortly.", 429);
      console.error("Supabase password reset request failed:", error.message);
      return apiError("Unable to send a password reset email right now.", 503);
    }

    return NextResponse.json({
      message: "If an account exists for this address, a password reset email has been sent.",
    }, { status: 202 });
  } catch (error) {
    console.error("Password reset request failed:", error);
    return apiError("Unable to send a password reset email right now.", 503);
  }
}
