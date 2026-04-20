import { NextRequest, NextResponse } from "next/server";
import { readdirSync, statSync, renameSync } from "fs";
import { join } from "path";

export async function POST(request: NextRequest) {
  try {
    const { newName } = await request.json();

    if (!newName || !newName.endsWith(".html")) {
      return NextResponse.json(
        { error: "Invalid filename - must end with .html" },
        { status: 400 }
      );
    }

    // Find the most recent HTML file in output directory
    const outputDir = "./output";
    const files = readdirSync(outputDir);
    const htmlFiles = files.filter((file: string) => file.endsWith(".html"));

    if (htmlFiles.length === 0) {
      return NextResponse.json(
        { error: "No HTML files found in output directory" },
        { status: 404 }
      );
    }

    // Get the most recently created HTML file
    const latestFile = htmlFiles
      .map((file: string) => ({
        name: file,
        path: join(outputDir, file),
        stats: statSync(join(outputDir, file)),
      }))
      .sort((a, b) => b.stats.mtime.getTime() - a.stats.mtime.getTime())[0];

    const newPath = join(outputDir, newName);

    // Rename the file
    renameSync(latestFile.path, newPath);

    return NextResponse.json({
      success: true,
      message: `File renamed from ${latestFile.name} to ${newName}`,
      oldName: latestFile.name,
      newName: newName,
    });
  } catch (error) {
    console.error("Error renaming file:", error);
    return NextResponse.json(
      { error: "Failed to rename file" },
      { status: 500 }
    );
  }
}
