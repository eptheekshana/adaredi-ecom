import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { readStore } from "@/server/db";
import { signSessionToken, verifySessionToken } from "@/server/crypto";
import type { PublicUser, User } from "@/server/types";

export const SESSION_COOKIE_NAME = "adaredi_session";
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export function attachSessionCookie(res: NextResponse, user: User): void {
  const token = signSessionToken({
    userId: user.id,
    role: user.role,
    exp: Date.now() + SEVEN_DAYS_MS,
  });
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
    secure: process.env.NODE_ENV === "production" && process.env.HTTPS === "true",
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentUser(): Promise<PublicUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = verifySessionToken(token);
  if (!payload) return null;

  const store = await readStore();
  const user = store.users.find((u) => u.id === payload.userId);
  if (!user) return null;
  return toPublicUser(user);
}
