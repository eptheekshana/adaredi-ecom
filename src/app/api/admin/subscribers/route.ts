import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth";
import { mutateStore } from "@/server/db";

export const runtime = "nodejs";

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const email = searchParams.get("email")?.trim().toLowerCase();
  if (!email) {
    return NextResponse.json({ error: "Email query parameter is required." }, { status: 400 });
  }

  const removed = await mutateStore((store) => {
    const idx = store.subscribers.findIndex(
      (s) => s.email.toLowerCase() === email
    );
    if (idx === -1) return false;
    store.subscribers.splice(idx, 1);
    return true;
  });

  if (!removed) {
    return NextResponse.json({ error: "Subscriber not found." }, { status: 404 });
  }
  return NextResponse.json({ deleted: true, email });
}
