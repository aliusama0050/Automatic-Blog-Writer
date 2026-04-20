import "dotenv/config";
import { NextRequest, NextResponse } from "next/server";
import type { RunPayload, ApiResponse, JobStatus } from "@/types";
import { logger } from "@/utils/logger";
import { errorHandler, ErrorType } from "@/utils/errorHandler";
import { healthChecker } from "@/utils/healthCheck";
import { initializeSystem } from "@/lib/systemInit";
import { createJob } from "@/lib/jobQueue";

export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    // Initialize system if not already done
    await initializeSystem();
    
    const payload: RunPayload = await request.json();

    // Basic validation
    if (!payload || typeof payload !== "object") {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid payload",
          errorType: ErrorType.UNKNOWN,
          duration: Date.now() - startTime,
          timestamp: new Date().toISOString(),
        },
        { status: 400 }
      );
    }

    // Check system health before accepting new jobs
    const health = await healthChecker.checkHealth();
    if (health.status === "unhealthy") {
      return NextResponse.json(
        {
          success: false,
          error: "System is unhealthy, please try again later",
          errorType: ErrorType.UNKNOWN,
          suggestions: ["Check system health", "Try again in a few minutes"],
          duration: Date.now() - startTime,
          timestamp: new Date().toISOString(),
        },
        { status: 503 }
      );
    }

    const job = createJob(payload);

    await logger.info("Job queued", { jobId: job.id, payload });

    return NextResponse.json({
      success: true,
      data: job,
      duration: Date.now() - startTime,
      timestamp: new Date().toISOString(),
    });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Run failed (unknown error)";
    const opalError = errorHandler.categorizeError(e as Error);

    await logger.error("Job creation failed", { error: msg });

    return NextResponse.json(
      {
        success: false,
        error: msg,
        errorType: opalError.type,
        suggestions: errorHandler.getErrorSuggestions(opalError),
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
