import { NextRequest, NextResponse } from "next/server";
import { PuppeteerService } from "@/lib/puppeteer-service";
import { JobManager } from "@/lib/job-manager";

// Configure route for long-running operations
export const maxDuration = 1800; // 30 minutes
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    console.log("📨 Received Opal job request");

    // Parse request body
    const body = await request.json();
    const { prompt, showBrowser = false } = body;

    // Validate input
    if (!prompt || typeof prompt !== "string" || prompt.trim().length === 0) {
      return NextResponse.json(
        { error: "Prompt is required and must be a non-empty string" },
        { status: 400 }
      );
    }

    // Check if a job is already running
    if (!JobManager.canStartNewJob()) {
      const currentJob = JobManager.getCurrentJob();
      return NextResponse.json(
        {
          error: "A job is already running",
          currentJob: {
            id: currentJob?.id,
            status: currentJob?.status,
            progress: currentJob?.progress,
          },
        },
        { status: 409 }
      );
    }

    // Create new job
    const job = JobManager.createJob(prompt.trim());
    console.log(`📝 Created job: ${job.id}`);

    // Start job execution asynchronously
    executeJobAsync(job.id, prompt.trim(), showBrowser);

    // Return job ID immediately
    return NextResponse.json({
      jobId: job.id,
      status: job.status,
      message: "Job started successfully",
    });
  } catch (error) {
    console.error("❌ Error starting Opal job:", error);
    return NextResponse.json({ error: "Failed to start job" }, { status: 500 });
  }
}

/**
 * Execute job asynchronously
 */
async function executeJobAsync(
  jobId: string,
  prompt: string,
  showBrowser: boolean
): Promise<void> {
  try {
    console.log(`🚀 Starting async execution for job: ${jobId}`);

    // Initialize browser
    await PuppeteerService.initializeBrowser(!showBrowser);

    // Ensure authentication
    const isAuthenticated = await PuppeteerService.ensureAuthenticated(jobId);
    if (!isAuthenticated) {
      console.log(`❌ Authentication failed for job: ${jobId}`);
      return;
    }

    // Execute the Opal job
    await PuppeteerService.executeOpalJob(jobId, prompt);

    console.log(`✅ Job completed successfully: ${jobId}`);
  } catch (error) {
    console.error(`❌ Job execution failed: ${jobId}`, error);
    JobManager.failJob(jobId, `Execution failed: ${error}`);
  }
}
