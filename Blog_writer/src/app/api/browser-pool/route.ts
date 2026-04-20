import { NextRequest, NextResponse } from "next/server";
import { logger } from "@/utils/logger";
import { ErrorType } from "@/utils/errorHandler";
import { browserPool } from "@/utils/browserPool";

export async function POST() {
  try {
    await logger.info("Initializing browser pool from API");

    // Initialize browser pool
    await browserPool.initialize();

    const stats = browserPool.getStats();

    return NextResponse.json({
      success: true,
      data: {
        message: "Browser pool initialized successfully",
        stats,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    await logger.error("Browser pool initialization failed", {
      error: String(error),
    });

    return NextResponse.json(
      {
        success: false,
        error: "Failed to initialize browser pool",
        errorType: ErrorType.UNKNOWN,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    await logger.info("Closing browser pool from API");

    // Close browser pool
    await browserPool.close();

    return NextResponse.json({
      success: true,
      data: {
        message: "Browser pool closed successfully",
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    await logger.error("Browser pool closure failed", {
      error: String(error),
    });

    return NextResponse.json(
      {
        success: false,
        error: "Failed to close browser pool",
        errorType: ErrorType.UNKNOWN,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const stats = browserPool.getStats();

    return NextResponse.json({
      success: true,
      data: stats,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    await logger.error("Failed to get browser pool stats", {
      error: String(error),
    });

    return NextResponse.json(
      {
        success: false,
        error: "Failed to get browser pool stats",
        errorType: ErrorType.UNKNOWN,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
