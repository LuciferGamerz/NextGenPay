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
  if (!appOrigin) return apiError("Email verification is not configured.", 503);

  try {
    const redirectTo = new URL("/auth/confirm?next=/login?verified=1", appOrigin).toString();
    const supabase = await createClient();
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: parsed.data.email.toLowerCase(),
      options: { emailRedirectTo: redirectTo },
    });

    if (error) {
      if (error.status === 429) return apiError("Too many email requests. Try again shortly.", 429);
      console.error("Supabase verification email resend failed:", error.message);
      return apiError("Unable to send a verification email right now.", 503);
    }

    return NextResponse.json({
      message: "If this address has an unverified account, a verification email has been sent.",
    }, { status: 202 });
  } catch (error) {
    console.error("Verification email resend failed:", error);
    return apiError("Unable to send a verification email right now.", 503);
  }
}
