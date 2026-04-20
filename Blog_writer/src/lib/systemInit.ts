import { healthChecker } from "@/utils/healthCheck";
import { browserPool } from "@/utils/browserPool";
import { logger } from "@/utils/logger";

let isInitialized = false;

export async function initializeSystem() {
  if (isInitialized) return;
  
  try {
    // Start health monitoring
    healthChecker.startPeriodicChecks();

    // Initialize browser pool
    await browserPool.initialize();

    await logger.info("System initialized successfully", {
      maxConcurrentJobs: Number(process.env.MAX_CONCURRENT_JOBS) || 3,
      outputDir: process.env.OUTPUT_DIR || "src/out",
    });
    
    isInitialized = true;
  } catch (error) {
    await logger.error("System initialization failed", {
      error: String(error),
    });
    throw error;
  }
}

// Graceful shutdown
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

async function shutdown(signal: string) {
  console.log(`Received ${signal}, shutting down...`);

  try {
    // Stop health checks
    healthChecker.stopPeriodicChecks();

    // Close browser pool
    await browserPool.close();

    console.log("System shutdown complete");
    process.exit(0);
  } catch (error) {
    await logger.error("Shutdown error", { error: String(error) });
    process.exit(1);
  }
}
