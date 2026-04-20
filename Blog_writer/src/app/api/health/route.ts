import { NextResponse } from "next/server";
import { healthChecker } from "@/utils/healthCheck";
import { browserPool } from "@/utils/browserPool";
import { logger } from "@/utils/logger";
import { ErrorType } from "@/utils/errorHandler";
import type { HealthStatus, ApiResponse } from "@/types";

export async function GET() {
  try {
    const health = await healthChecker.checkHealth();
    const poolStats = browserPool.getStats();

    const response: ApiResponse<HealthStatus> = {
      success: true,
      data: {
        ...health,
        // Add additional metrics
        checks: {
          ...health.checks,
          browserPool:
            poolStats.totalContexts > 0 || poolStats.activeContexts > 0,
        },
      },
      timestamp: new Date().toISOString(),
    };

    const statusCode =
      health.status === "healthy"
        ? 200
        : health.status === "degraded"
        ? 200
        : 503;

    return NextResponse.json(response, { status: statusCode });
  } catch (error) {
    await logger.error("Health check failed", { error: String(error) });

    return NextResponse.json(
      {
        success: false,
        error: "Health check failed",
        errorType: ErrorType.UNKNOWN,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
