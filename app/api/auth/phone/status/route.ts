import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Sign in with a verified account to manage mobile verification." }, { status: 401 });

    return NextResponse.json({
      phone: user.phone,
      phoneConfirmedAt: user.phoneConfirmedAt,
      pendingPhone: user.pendingPhone,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Supabase phone verification status lookup failed:", error);
    return NextResponse.json({ error: "Mobile verification status is temporarily unavailable." }, { status: 503 });
  }
}
