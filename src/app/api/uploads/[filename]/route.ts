import fs from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import {
  getContentTypeForFilename,
  getUploadsDir,
  isSafeUploadFilename,
} from "@/server/uploads";

export const runtime = "nodejs";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;

  if (!isSafeUploadFilename(filename)) {
    return NextResponse.json({ error: "Invalid filename." }, { status: 400 });
  }

  const contentType = getContentTypeForFilename(filename);
  if (!contentType) {
    return NextResponse.json({ error: "Unsupported media type." }, { status: 400 });
  }

  const filePath = path.join(getUploadsDir(), filename);
  try {
    const fileBuffer = await fs.readFile(filePath);
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(fileBuffer.byteLength),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "Image not found." }, { status: 404 });
  }
}
