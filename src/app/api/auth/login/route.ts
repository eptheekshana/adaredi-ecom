import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { attachSessionCookie, toPublicUser } from "@/server/auth";
import { verifyPassword } from "@/server/crypto";
import { readStore } from "@/server/db";

export const runtime = "nodejs";

const LoginSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
  password: z.string().min(1, "Please enter your password."),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password } = LoginSchema.parse(body);

    const store = await readStore();
    const user = store.users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase()
    );

    if (
      !user ||
      !verifyPassword(password, user.passwordHash, user.passwordSalt)
    ) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const res = NextResponse.json({ user: toPublicUser(user) });
    attachSessionCookie(res, user);
    return res;
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: err.errors[0]?.message || "Invalid login input." },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Unable to sign in right now." },
      { status: 500 }
    );
  }
}
