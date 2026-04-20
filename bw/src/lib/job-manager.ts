import { Job, JobStatus, JobProgress } from "@/types/job";
import { v4 as uuidv4 } from "uuid";

/**
 * Job state management for single-job-at-a-time execution
 * Uses in-memory storage for simplicity
 */
export class JobManager {
  private static currentJob: Job | null = null;
  private static listeners: Set<(job: Job | null) => void> = new Set();

  /**
   * Create a new job
   */
  static createJob(prompt: string): Job {
    // Cancel any existing job
    if (
      this.currentJob &&
      this.currentJob.status !== "completed" &&
      this.currentJob.status !== "failed"
    ) {
      this.updateJobStatus(
        this.currentJob.id,
        "failed",
        "New job started, previous job cancelled"
      );
    }

    const job: Job = {
      id: uuidv4(),
      status: "idle",
      prompt,
      createdAt: new Date(),
      updatedAt: new Date(),
      currentStep: "Initializing...",
    };

    this.currentJob = job;
    this.notifyListeners();

    console.log(`📝 Created new job: ${job.id}`);
    return job;
  }

  /**
   * Get current job
   */
  static getCurrentJob(): Job | null {
    return this.currentJob;
  }

  /**
   * Get job by ID
   */
  static getJob(jobId: string): Job | null {
    if (this.currentJob && this.currentJob.id === jobId) {
      return this.currentJob;
    }
    return null;
  }

  /**
   * Update job status
   */
  static updateJobStatus(
    jobId: string,
    status: JobStatus,
    currentStep?: string,
    error?: string
  ): boolean {
    if (!this.currentJob || this.currentJob.id !== jobId) {
      console.warn(`Job not found: ${jobId}`);
      return false;
    }

    this.currentJob.status = status;
    this.currentJob.updatedAt = new Date();

    if (currentStep) {
      this.currentJob.currentStep = currentStep;
    }

    if (error) {
      this.currentJob.error = error;
    }

    // Progress tracking removed

    // Calculate estimated time remaining
    this.currentJob.estimatedTimeRemaining =
      this.calculateEstimatedTimeRemaining();

    console.log(`📊 Job ${jobId} status: ${status} - ${currentStep || ""}`);
    this.notifyListeners();
    return true;
  }

  /**
   * Update job step (progress removed)
   */
  static updateJobStep(jobId: string, currentStep: string): boolean {
    if (!this.currentJob || this.currentJob.id !== jobId) {
      return false;
    }

    this.currentJob.currentStep = currentStep;
    this.currentJob.updatedAt = new Date();
    this.currentJob.estimatedTimeRemaining =
      this.calculateEstimatedTimeRemaining();

    this.notifyListeners();
    return true;
  }

  /**
   * Set job download info
   */
  static setJobDownload(
    jobId: string,
    filename: string,
    downloadUrl: string
  ): boolean {
    if (!this.currentJob || this.currentJob.id !== jobId) {
      return false;
    }

    this.currentJob.filename = filename;
    this.currentJob.downloadUrl = downloadUrl;
    this.currentJob.updatedAt = new Date();

    console.log(`📁 Job ${jobId} download ready: ${filename}`);
    this.notifyListeners();
    return true;
  }

  /**
   * Complete job
   */
  static completeJob(
    jobId: string,
    filename?: string,
    downloadUrl?: string
  ): boolean {
    if (!this.currentJob || this.currentJob.id !== jobId) {
      return false;
    }

    this.currentJob.status = "completed";
    this.currentJob.currentStep = "Completed successfully";
    this.currentJob.updatedAt = new Date();

    if (filename) {
      this.currentJob.filename = filename;
    }

    if (downloadUrl) {
      this.currentJob.downloadUrl = downloadUrl;
    }

    console.log(`✅ Job ${jobId} completed`);
    this.notifyListeners();
    return true;
  }

  /**
   * Fail job
   */
  static failJob(jobId: string, error: string): boolean {
    if (!this.currentJob || this.currentJob.id !== jobId) {
      return false;
    }

    this.currentJob.status = "failed";
    this.currentJob.error = error;
    this.currentJob.currentStep = "Failed";
    this.currentJob.updatedAt = new Date();

    console.log(`❌ Job ${jobId} failed: ${error}`);
    this.notifyListeners();
    return true;
  }

  /**
   * Clear current job
   */
  static clearCurrentJob(): void {
    this.currentJob = null;
    this.notifyListeners();
    console.log("🗑️  Current job cleared");
  }

  /**
   * Subscribe to job updates
   */
  static subscribe(listener: (job: Job | null) => void): () => void {
    this.listeners.add(listener);

    // Return unsubscribe function
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Get job progress for API responses
   */
  static getJobProgress(jobId: string): JobProgress | null {
    const job = this.getJob(jobId);
    if (!job) return null;

    return {
      status: job.status,
      currentStep: job.currentStep,
      error: job.error,
      downloadUrl: job.downloadUrl,
      filename: job.filename,
      estimatedTimeRemaining: job.estimatedTimeRemaining,
    };
  }

  /**
   * Check if a job can be started
   */
  static canStartNewJob(): boolean {
    return (
      !this.currentJob ||
      this.currentJob.status === "completed" ||
      this.currentJob.status === "failed"
    );
  }

  /**
   * Calculate estimated time remaining (simplified without progress)
   */
  private static calculateEstimatedTimeRemaining(): number | undefined {
    if (!this.currentJob) return undefined;

    const elapsed = Date.now() - this.currentJob.createdAt.getTime();

    // Simple time estimates based on status
    switch (this.currentJob.status) {
      case "authenticating":
        return Math.max(0, 300 - Math.round(elapsed / 1000)); // 5 minutes max
      case "waiting_for_start":
        return Math.max(0, 1800 - Math.round(elapsed / 1000)); // 30 minutes max
      case "generating":
        return Math.max(0, 1800 - Math.round(elapsed / 1000)); // 30 minutes max
      case "downloading":
        return Math.max(0, 300 - Math.round(elapsed / 1000)); // 5 minutes max
      default:
        return undefined;
    }
  }

  /**
   * Notify all listeners
   */
  private static notifyListeners(): void {
    this.listeners.forEach((listener) => {
      try {
        listener(this.currentJob);
      } catch (error) {
        console.error("Error notifying job listener:", error);
      }
    });
  }

  /**
   * Get job statistics
   */
  static getJobStats(): {
    totalJobs: number;
    currentJobId: string | null;
    currentStatus: JobStatus | null;
    uptime: number;
  } {
    return {
      totalJobs: this.currentJob ? 1 : 0,
      currentJobId: this.currentJob?.id || null,
      currentStatus: this.currentJob?.status || null,
      uptime: this.currentJob
        ? Date.now() - this.currentJob.createdAt.getTime()
        : 0,
    };
  }
}
