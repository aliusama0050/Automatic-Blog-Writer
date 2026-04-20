import { NextRequest, NextResponse } from "next/server";
import * as fs from "fs/promises";
import * as path from "path";

const OUTPUT_DIR: string =
  process.env.OUTPUT_DIR || path.join(process.cwd(), "src", "out");

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const file = path.join(OUTPUT_DIR, `${params.id}.html`);
    const fileContent = await fs.readFile(file, "utf-8");
    
    return new NextResponse(fileContent, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Disposition": `attachment; filename="report-${params.id}.html"`,
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
