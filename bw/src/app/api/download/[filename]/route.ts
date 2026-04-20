import { NextRequest, NextResponse } from "next/server";
import { readFile, unlink } from "fs/promises";
import { join } from "path";
import { existsSync } from "fs";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  try {
    const { filename } = await params;

    if (!filename) {
      return NextResponse.json(
        { error: "Filename is required" },
        { status: 400 }
      );
    }

    // Validate filename to prevent directory traversal
    if (
      filename.includes("..") ||
      filename.includes("/") ||
      filename.includes("\\")
    ) {
      return NextResponse.json({ error: "Invalid filename" }, { status: 400 });
    }

    // Construct file path
    const filepath = join("./output", filename);

    // Check if file exists
    if (!existsSync(filepath)) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    // Read file
    const fileBuffer = await readFile(filepath);

    // Set appropriate headers for download
    const headers = new Headers();
    headers.set("Content-Type", "text/html");
    headers.set("Content-Disposition", `attachment; filename="${filename}"`);
    headers.set("Content-Length", fileBuffer.length.toString());

    // Clean up file after a delay (optional)
    // Note: In production, you might want to keep files for a certain period
    setTimeout(async () => {
      try {
        await unlink(filepath);
        console.log(`🗑️  Cleaned up file: ${filename}`);
      } catch (error) {
        console.error("Failed to clean up file:", error);
      }
    }, 300000); // 5 minutes

    // Return file as response
    return new NextResponse(new Uint8Array(fileBuffer), {
      status: 200,
      headers,
    });
  } catch (error) {
    console.error("❌ Error downloading file:", error);
    return NextResponse.json(
      { error: "Failed to download file" },
      { status: 500 }
    );
  }
}
