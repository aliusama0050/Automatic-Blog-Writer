import { NextRequest, NextResponse } from "next/server";
import { readdirSync, statSync } from "fs";
import { join } from "path";
import { FileInfo } from "@/types/job";

export async function GET(request: NextRequest) {
  try {
    const outputDir = "./output";
    const jsonDir = "./json";

    // Get all HTML files from output directory
    const htmlFiles = readdirSync(outputDir)
      .filter((file) => file.endsWith(".html"))
      .map((file) => {
        const filePath = join(outputDir, file);
        const stats = statSync(filePath);

        return {
          filename: file,
          htmlPath: filePath,
          createdAt: stats.birthtime,
          size: stats.size,
        };
      })
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()); // Sort by newest first

    // Check for corresponding JSON files
    const filesWithJson: FileInfo[] = htmlFiles.map((htmlFile) => {
      const jsonFilename = htmlFile.filename.replace(".html", ".json");
      const jsonPath = join(jsonDir, jsonFilename);

      let jsonStats = null;
      try {
        jsonStats = statSync(jsonPath);
      } catch (error) {
        // JSON file doesn't exist
      }

      return {
        filename: htmlFile.filename,
        htmlPath: htmlFile.htmlPath,
        jsonPath: jsonStats ? jsonPath : undefined,
        createdAt: htmlFile.createdAt,
        size: htmlFile.size,
        hasJson: !!jsonStats,
      };
    });

    return NextResponse.json({
      files: filesWithJson,
      total: filesWithJson.length,
      withJson: filesWithJson.filter((f) => f.hasJson).length,
    });
  } catch (error) {
    console.error("Error listing files:", error);
    return NextResponse.json(
      { error: "Failed to list files" },
      { status: 500 }
    );
  }
}





