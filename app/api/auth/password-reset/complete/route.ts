import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { apiError, requireSameOrigin } from "@/lib/http-security";

const schema = z.object({
  password: z.string().min(12).max(72).refine((value) => Buffer.byteLength(value, "utf8") <= 72),
});

export async function POST(request: Request) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("Use a password of at least 12 characters.");

  try {
    const supabase = await createClient();
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError) throw userError;
    if (!userData.user || !userData.user.email_confirmed_at) {
      return apiError("Open a valid password reset link before setting a new password.", 401);
    }

    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    if (error) {
      console.error("Supabase password update failed:", error.message);
      return apiError("Unable to update your password. Request a new reset email and try again.", 400);
    }

    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      console.error("Password reset session sign-out failed:", signOutError.message);
    }

    return NextResponse.json({
      message: "Password updated. Sign in again with your new password.",
    });
  } catch (error) {
    console.error("Password reset completion failed:", error);
    return apiError("Unable to update your password right now.", 503);
  }
}
