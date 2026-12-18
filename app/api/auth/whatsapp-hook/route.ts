import { NextResponse } from "next/server";
import { Webhook } from "standardwebhooks";
import { z } from "zod";

export const runtime = "nodejs";

const eventSchema = z.object({
  user: z.object({
    phone: z.string().regex(/^\+[1-9]\d{7,14}$/),
  }),
  sms: z.object({
    otp: z.string().regex(/^\d{6}$/),
  }),
});

const configSchema = z.object({
  accessToken: z.string().min(1),
  phoneNumberId: z.string().regex(/^\d+$/),
  templateName: z.string().regex(/^[a-z0-9_]{1,512}$/),
  templateLanguage: z.string().regex(/^[A-Za-z]{2,3}(?:_[A-Za-z0-9]{2,8})?$/),
  graphApiVersion: z.string().regex(/^v\d+\.\d+$/),
});

export async function POST(request: Request) {
  const configuredSecret = process.env.SEND_SMS_HOOK_SECRETS;
  const secretMatch = configuredSecret?.match(/^v1,whsec_([A-Za-z0-9+/=]+)$/);
  if (!secretMatch) {
    console.error("Supabase WhatsApp hook secret is missing or malformed.");
    return NextResponse.json({ error: "WhatsApp verification is not configured." }, { status: 503 });
  }

  const rawBody = await request.text();
  let payload: unknown;
  try {
    const webhook = new Webhook(secretMatch[1]);
    payload = webhook.verify(rawBody, Object.fromEntries(request.headers.entries()));
  } catch {
    return NextResponse.json({ error: "Invalid Supabase hook signature." }, { status: 401 });
  }

  const event = eventSchema.safeParse(payload);
  if (!event.success) {
    return NextResponse.json({ error: "Invalid Supabase SMS hook payload." }, { status: 400 });
  }

  const config = configSchema.safeParse({
    accessToken: process.env.META_WHATSAPP_ACCESS_TOKEN,
    phoneNumberId: process.env.META_WHATSAPP_PHONE_NUMBER_ID,
    templateName: process.env.META_WHATSAPP_AUTH_TEMPLATE_NAME,
    templateLanguage: process.env.META_WHATSAPP_AUTH_TEMPLATE_LANGUAGE,
    graphApiVersion: process.env.META_WHATSAPP_GRAPH_API_VERSION ?? "v27.0",
  });
  if (!config.success) {
    console.error("Meta WhatsApp authentication template configuration is incomplete.");
    return NextResponse.json({ error: "WhatsApp verification is not configured." }, { status: 503 });
  }

  let response: Response;
  try {
    response = await fetch(
      `https://graph.facebook.com/${config.data.graphApiVersion}/${config.data.phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.data.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: event.data.user.phone,
          type: "template",
          template: {
            name: config.data.templateName,
            language: { code: config.data.templateLanguage },
            components: [
              {
                type: "body",
                parameters: [{ type: "text", text: event.data.sms.otp }],
              },
              {
                type: "button",
                sub_type: "url",
                index: "0",
                parameters: [{ type: "text", text: event.data.sms.otp }],
              },
            ],
          },
        }),
        cache: "no-store",
      },
    );
  } catch (error) {
    console.error("Meta WhatsApp OTP request failed:", error);
    return NextResponse.json({ error: "WhatsApp code delivery failed." }, { status: 502 });
  }

  if (!response.ok) {
    console.error("Meta WhatsApp OTP delivery failed:", { status: response.status });
    return NextResponse.json({ error: "WhatsApp code delivery failed." }, { status: 502 });
  }

  return new NextResponse(null, { status: 200, headers: { "Cache-Control": "no-store" } });
}
