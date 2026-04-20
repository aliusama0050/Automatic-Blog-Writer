import { NextRequest, NextResponse } from "next/server";
import { readFileSync, existsSync } from "fs";
import { join } from "path";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  try {
    const { filename } = await params;

    // Validate filename to prevent directory traversal
    if (!filename || filename.includes("..") || !filename.endsWith(".html")) {
      return NextResponse.json({ error: "Invalid filename" }, { status: 400 });
    }

    // Convert HTML filename to JSON filename
    const jsonFilename = filename.replace(".html", ".json");
    const filePath = join("./json", jsonFilename);

    if (!existsSync(filePath)) {
      return NextResponse.json(
        { error: "JSON file not found" },
        { status: 404 }
      );
    }

    const jsonContent = readFileSync(filePath, "utf-8");
    const parsedJson = JSON.parse(jsonContent);

    // Detect format and add appropriate headers
    const isPayloadOnly = !parsedJson.payload && !parsedJson.debug;
    const formatType = isPayloadOnly ? "payload-only" : "payload-with-debug";

    return NextResponse.json(parsedJson, {
      headers: {
        "Cache-Control": "no-cache",
        "X-Content-Format": formatType,
      },
    });
  } catch (error) {
    console.error("Error serving JSON file:", error);
    return NextResponse.json(
      { error: "Failed to serve JSON file" },
      { status: 500 }
    );
  }
}
