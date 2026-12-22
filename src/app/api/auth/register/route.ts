import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { attachSessionCookie, toPublicUser } from "@/server/auth";
import { hashPassword } from "@/server/crypto";
import { mutateStore } from "@/server/db";
import type { User } from "@/server/types";

export const runtime = "nodejs";

const RegisterSchema = z.object({
  name: z.string().min(2, "Please enter your full name.").max(80),
  email: z.string().email("Please enter a valid email address."),
  phone: z.string().max(30).optional(),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters long.")
    .max(100),
});

class DuplicateEmailError extends Error {}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = RegisterSchema.parse(body);

    const newUser = await mutateStore((store) => {
      const normalizedEmail = parsed.email.trim().toLowerCase();
      if (
        store.users.some((u) => u.email.toLowerCase() === normalizedEmail)
      ) {
        throw new DuplicateEmailError(
          "An account with this email already exists."
        );
      }

      const { hash, salt } = hashPassword(parsed.password);
      const user: User = {
        id: `usr-${Date.now()}`,
        name: parsed.name.trim(),
        email: normalizedEmail,
        phone: parsed.phone?.trim() || undefined,
        role: "customer",
        passwordHash: hash,
        passwordSalt: salt,
        createdAt: new Date().toISOString(),
      };

      store.users.push(user);
      return user;
    });

    const res = NextResponse.json(
      { user: toPublicUser(newUser) },
      { status: 201 }
    );
    attachSessionCookie(res, newUser);
    return res;
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: err.errors[0]?.message || "Invalid registration details." },
        { status: 400 }
      );
    }
    if (err instanceof DuplicateEmailError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    return NextResponse.json(
      { error: "Unable to create account." },
      { status: 500 }
    );
  }
}
