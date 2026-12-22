import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { mutateStore } from "@/server/db";

export const runtime = "nodejs";

const NewsletterSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email } = NewsletterSchema.parse(body);
    const normalized = email.trim().toLowerCase();

    const already = await mutateStore((store) => {
      const exists = store.subscribers.some(
        (s) => s.email.toLowerCase() === normalized
      );
      if (!exists) {
        store.subscribers.unshift({
          email: normalized,
          subscribedAt: new Date().toISOString(),
        });
      }
      return exists;
    });

    return NextResponse.json({
      subscribed: true,
      message: already
        ? "You're already subscribed to the Adaredi Journal!"
        : "Welcome to Adaredi! You'll receive updates on new cotton designs & holiday drops.",
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: err.errors[0]?.message || "Invalid email address." },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Unable to subscribe right now." },
      { status: 500 }
    );
  }
}
