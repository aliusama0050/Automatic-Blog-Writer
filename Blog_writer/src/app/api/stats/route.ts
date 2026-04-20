import { NextResponse } from "next/server";
import { jobQueue, activeJobs } from "@/lib/jobQueue";
import { browserPool } from "@/utils/browserPool";
import { healthChecker } from "@/utils/healthCheck";
import { logger } from "@/utils/logger";
import { ErrorType } from "@/utils/errorHandler";

export async function GET() {
  try {
    const stats = {
      jobs: {
        total: jobQueue.size,
        active: activeJobs,
        pending: Array.from(jobQueue.values()).filter(
          (j) => j.status === "pending"
        ).length,
        completed: Array.from(jobQueue.values()).filter(
          (j) => j.status === "completed"
        ).length,
        failed: Array.from(jobQueue.values()).filter(
          (j) => j.status === "failed"
        ).length,
      },
      browserPool: browserPool.getStats(),
      health: {
        consecutiveFailures: healthChecker.getConsecutiveFailures(),
        timeSinceLastCheck: healthChecker.getTimeSinceLastCheck(),
      },
      uptime: process.uptime(),
      memory: process.memoryUsage(),
    };

    return NextResponse.json({
      success: true,
      data: stats,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    await logger.error("Stats retrieval failed", { error: String(error) });

    return NextResponse.json(
      {
        success: false,
        error: "Stats retrieval failed",
        errorType: ErrorType.UNKNOWN,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
