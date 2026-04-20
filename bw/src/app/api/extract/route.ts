import { NextRequest, NextResponse } from "next/server";
import { HtmlExtractor } from "@/lib/html-extractor";
import { existsSync } from "fs";
import { join } from "path";

export async function POST(request: NextRequest) {
  try {
    const { filename, saveMode } = await request.json();

    // Validate input
    if (!filename || !filename.endsWith(".html")) {
      return NextResponse.json(
        { error: "Invalid filename - must be an HTML file" },
        { status: 400 }
      );
    }

    if (saveMode && !["payload", "both"].includes(saveMode)) {
      return NextResponse.json(
        { error: "Invalid saveMode - must be 'payload' or 'both'" },
        { status: 400 }
      );
    }

    // Check if HTML file exists
    const htmlFilePath = join("./output", filename);
    if (!existsSync(htmlFilePath)) {
      return NextResponse.json(
        { error: "HTML file not found" },
        { status: 404 }
      );
    }

    // Determine save mode
    const savePublishOnly = saveMode === "payload" || saveMode === undefined;

    // Extract content
    console.log(
      `🔄 Re-extracting content from: ${filename} (mode: ${
        savePublishOnly ? "payload" : "both"
      })`
    );
    const jsonFilePath = await HtmlExtractor.extractAndSave(
      htmlFilePath,
      savePublishOnly
    );

    if (!jsonFilePath) {
      return NextResponse.json(
        { error: "Failed to extract content" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Content extracted successfully (${
        savePublishOnly ? "payload only" : "with debug info"
      })`,
      jsonFilePath,
      saveMode: savePublishOnly ? "payload" : "both",
    });
  } catch (error) {
    console.error("Error in extract API:", error);
    return NextResponse.json(
      { error: "Internal server error during extraction" },
      { status: 500 }
    );
  }
}
