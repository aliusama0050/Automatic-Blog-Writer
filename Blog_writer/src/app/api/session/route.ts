import { NextRequest, NextResponse } from "next/server";
import { logger } from "@/utils/logger";
import { ErrorType } from "@/utils/errorHandler";
import * as fs from "fs/promises";
import * as path from "path";

export async function POST() {
  try {
    await logger.info("Creating new session from API");

    const storagePath =
      process.env.STORAGE_STATE ||
      path.join(process.cwd(), "src", "storageState.json");

    // Create a basic valid storage state
    const storageState = {
      cookies: [],
      origins: [],
      localStorage: [],
      sessionStorage: [],
    };

    // Ensure directory exists
    await fs.mkdir(path.dirname(storagePath), { recursive: true });

    // Write the storage state
    await fs.writeFile(storagePath, JSON.stringify(storageState, null, 2));

    return NextResponse.json({
      success: true,
      data: {
        message: "Session storage created successfully",
        path: storagePath,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    await logger.error("Session creation failed", {
      error: String(error),
    });

    return NextResponse.json(
      {
        success: false,
        error: "Failed to create session storage",
        errorType: ErrorType.UNKNOWN,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    await logger.info("Clearing session from API");

    const storagePath =
      process.env.STORAGE_STATE ||
      path.join(process.cwd(), "src", "storageState.json");

    // Remove the storage state file
    try {
      await fs.unlink(storagePath);
    } catch (err) {
      // File might not exist, that's okay
    }

    return NextResponse.json({
      success: true,
      data: {
        message: "Session storage cleared successfully",
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    await logger.error("Session clearing failed", {
      error: String(error),
    });

    return NextResponse.json(
      {
        success: false,
        error: "Failed to clear session storage",
        errorType: ErrorType.UNKNOWN,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const storagePath =
      process.env.STORAGE_STATE ||
      path.join(process.cwd(), "src", "storageState.json");

    let exists = false;
    let isValid = false;
    let cookiesCount = 0;

    try {
      await fs.access(storagePath);
      exists = true;

      const content = await fs.readFile(storagePath, "utf8");
      const storageState = JSON.parse(content);

      isValid =
        storageState &&
        typeof storageState === "object" &&
        storageState.cookies &&
        Array.isArray(storageState.cookies);

      cookiesCount = storageState.cookies?.length || 0;
    } catch (err) {
      // File doesn't exist or is invalid
    }

    return NextResponse.json({
      success: true,
      data: {
        exists,
        isValid,
        cookiesCount,
        path: storagePath,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    await logger.error("Failed to get session info", {
      error: String(error),
    });

    return NextResponse.json(
      {
        success: false,
        error: "Failed to get session info",
        errorType: ErrorType.UNKNOWN,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
