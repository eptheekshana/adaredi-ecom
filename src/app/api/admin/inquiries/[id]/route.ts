import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/server/auth";
import { mutateStore } from "@/server/db";

export const runtime = "nodejs";

const UpdateInquirySchema = z.object({
  status: z.enum(["new", "read"]),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { id } = await context.params;
  try {
    const body = await req.json();
    const parsed = UpdateInquirySchema.parse(body);

    const updated = await mutateStore((store) => {
      const inquiry = store.inquiries.find((i) => i.id === id);
      if (!inquiry) return null;
      inquiry.status = parsed.status;
      return inquiry;
    });

    if (!updated) {
      return NextResponse.json({ error: "Inquiry not found." }, { status: 404 });
    }
    return NextResponse.json({ inquiry: updated });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: err.errors[0]?.message || "Invalid inquiry status." },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Failed to update inquiry." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { id } = await context.params;
  const removed = await mutateStore((store) => {
    const idx = store.inquiries.findIndex((i) => i.id === id);
    if (idx === -1) return false;
    store.inquiries.splice(idx, 1);
    return true;
  });

  if (!removed) {
    return NextResponse.json({ error: "Inquiry not found." }, { status: 404 });
  }
  return NextResponse.json({ deleted: true, id });
}
