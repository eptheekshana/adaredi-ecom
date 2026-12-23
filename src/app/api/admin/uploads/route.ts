import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth";
import {
  detectImageType,
  ensureUploadsDir,
  MAX_UPLOAD_BYTES,
  MAX_UPLOAD_FILES,
} from "@/server/uploads";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const rawEntries = [
      ...formData.getAll("files"),
      ...formData.getAll("file"),
    ];
    const files = rawEntries.filter((entry): entry is File => entry instanceof File);

    if (files.length === 0) {
      return NextResponse.json(
        { error: "Please select at least one photo to upload." },
        { status: 400 }
      );
    }

    if (files.length > MAX_UPLOAD_FILES) {
      return NextResponse.json(
        { error: `You can upload up to ${MAX_UPLOAD_FILES} photos at a time.` },
        { status: 400 }
      );
    }

    const uploadsDir = await ensureUploadsDir();
    const savedUrls: string[] = [];

    for (const file of files) {
      if (file.size === 0) {
        return NextResponse.json(
          { error: `File "${file.name}" is empty.` },
          { status: 400 }
        );
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        return NextResponse.json(
          {
            error: `"${file.name}" exceeds the 8 MB maximum photo size.`,
          },
          { status: 400 }
        );
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const detected = detectImageType(buffer);
      if (!detected) {
        return NextResponse.json(
          {
            error: `"${file.name}" is not a supported image format. Please upload JPG, PNG, WebP, GIF, or AVIF photos.`,
          },
          { status: 400 }
        );
      }

      const randomId = crypto.randomBytes(6).toString("hex");
      const filename = `prod-${Date.now()}-${randomId}.${detected.ext}`;
      const targetPath = path.join(uploadsDir, filename);
      await fs.writeFile(targetPath, buffer);
      savedUrls.push(`/api/uploads/${filename}`);
    }

    return NextResponse.json({ urls: savedUrls }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to upload product photos." },
      { status: 500 }
    );
  }
}
