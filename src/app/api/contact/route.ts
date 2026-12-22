import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { mutateStore } from "@/server/db";
import type { ContactInquiry } from "@/server/types";

export const runtime = "nodejs";

const ContactSchema = z.object({
  name: z.string().min(2, "Please enter your name.").max(80),
  email: z.string().email("Please enter a valid email address."),
  phone: z.string().min(6, "Please enter a phone number.").max(30),
  subject: z.string().min(3, "Please enter a subject.").max(140),
  message: z.string().min(10, "Please tell us how we can help.").max(2000),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = ContactSchema.parse(body);

    const inquiry = await mutateStore((store) => {
      const item: ContactInquiry = {
        id: `inq-${Date.now()}`,
        name: parsed.name.trim(),
        email: parsed.email.trim(),
        phone: parsed.phone.trim(),
        subject: parsed.subject.trim(),
        message: parsed.message.trim(),
        status: "new",
        createdAt: new Date().toISOString(),
      };
      store.inquiries.unshift(item);
      return item;
    });

    return NextResponse.json(
      {
        inquiry,
        message:
          "Thank you for reaching out to Adaredi! Our Kadawatha team will reply within 24 hours.",
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: err.errors[0]?.message || "Please check your form details." },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Unable to submit inquiry right now." },
      { status: 500 }
    );
  }
}
