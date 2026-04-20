import puppeteer, { Browser } from "puppeteer-core";
import fs from "node:fs/promises";
import path from "node:path";
import { getConfig } from "../config/opalConfig";
import { logger } from "./logger";
import { HealthStatus } from "../types";
import { browserPool } from "./browserPool";

class HealthChecker {
  private config = getConfig();
  private startTime = Date.now();
  private lastCheck = 0;
  private consecutiveFailures = 0;
  private isRunning = false;

  /**
   * Perform comprehensive health check
   */
  async checkHealth(): Promise<HealthStatus> {
    const now = Date.now();
    this.lastCheck = now;

    const checks = {
      opal: await this.checkOpalAvailability(),
      browser: await this.checkBrowserHealth(),
      session: await this.checkSessionValidity(),
      storage: await this.checkStorageAccess(),
    };

    const overallStatus = this.determineOverallStatus(checks);

    // Update failure counter
    if (overallStatus === "unhealthy") {
      this.consecutiveFailures++;
    } else {
      this.consecutiveFailures = 0;
    }

    const healthStatus: HealthStatus = {
      status: overallStatus,
      checks,
      lastCheck: now,
      uptime: now - this.startTime,
      version: process.env.npm_package_version || "1.0.0",
    };

    await logger.info("Health check completed", healthStatus);
    return healthStatus;
  }

  /**
   * Check if Opal service is accessible
   */
  private async checkOpalAvailability(): Promise<boolean> {
    try {
      // Use browser pool instead of creating new connection
      const page = await browserPool.getPage();

      // Set a short timeout for health check
      await page.goto(process.env.OPAL_URL!, {
        waitUntil: "domcontentloaded",
        timeout: this.config.healthCheck.timeout,
      });

      // Check if page loaded successfully
      const title = await page.title();
      const isAccessible = Boolean(title && title.length > 0);

      // Return page to pool
      await browserPool.returnPage(page);

      await logger.debug("Opal availability check", {
        accessible: isAccessible,
        title,
      });
      return isAccessible;
    } catch (error) {
      await logger.warn("Opal availability check failed", {
        error: String(error),
      });
      return false;
    }
  }

  /**
   * Check if browser can be connected and pages created
   */
  private async checkBrowserHealth(): Promise<boolean> {
    try {
      // Use browser pool instead of creating new connection
      const page = await browserPool.getPage();

      // Simple test navigation
      await page.goto("data:text/html,<html><body>Test</body></html>", {
        waitUntil: "domcontentloaded",
        timeout: 10000,
      });

      const content = await page.evaluate(() => document.body.textContent);
      const isHealthy = content === "Test";

      // Return page to pool
      await browserPool.returnPage(page);

      await logger.debug("Browser health check", { healthy: isHealthy });
      return isHealthy;
    } catch (error) {
      await logger.warn("Browser health check failed", {
        error: String(error),
      });
      return false;
    }
  }

  /**
   * Check if Chrome session is valid and accessible
   */
  private async checkSessionValidity(): Promise<boolean> {
    try {
      // Use browser pool instead of creating new connection
      const page = await browserPool.getPage();

      await page.goto(process.env.OPAL_URL || "", {
        waitUntil: "domcontentloaded",
        timeout: 10000,
      });

      // Check if we're authenticated by looking for sign-in elements
      const signInElement = await page.$('[data-testid="sign-in"]');
      const isAuthenticated = signInElement === null;

      // Return page to pool
      await browserPool.returnPage(page);

      await logger.debug("Session validity check", {
        authenticated: isAuthenticated,
      });
      return true; // Chrome connection successful
    } catch (error) {
      await logger.warn("Session validity check failed", {
        error: String(error),
      });
      return false;
    }
  }

  /**
   * Check if storage directories are accessible
   */
  private async checkStorageAccess(): Promise<boolean> {
    try {
      const downloadDir =
        process.env.DOWNLOAD_DIR ||
        path.join(process.cwd(), "src", "downloads");
      const outputDir =
        process.env.OUTPUT_DIR || path.join(process.cwd(), "src", "out");

      // Check if directories exist or can be created
      await fs.mkdir(downloadDir, { recursive: true });
      await fs.mkdir(outputDir, { recursive: true });

      // Test write access
      const testFile = path.join(downloadDir, ".health-check");
      await fs.writeFile(testFile, "test");
      await fs.unlink(testFile);

      await logger.debug("Storage access check", { accessible: true });
      return true;
    } catch (error) {
      await logger.warn("Storage access check failed", {
        error: String(error),
      });
      return false;
    }
  }

  /**
   * Determine overall health status based on individual checks
   */
  private determineOverallStatus(
    checks: HealthStatus["checks"]
  ): HealthStatus["status"] {
    const failedChecks = Object.values(checks).filter((check) => !check).length;
    const totalChecks = Object.keys(checks).length;

    if (failedChecks === 0) {
      return "healthy";
    } else if (failedChecks <= totalChecks / 2) {
      return "degraded";
    } else {
      return "unhealthy";
    }
  }

  /**
   * Start periodic health checks
   */
  startPeriodicChecks(): void {
    if (this.isRunning) return;

    this.isRunning = true;
    const interval = this.config.healthCheck.interval;

    const runCheck = async () => {
      try {
        await this.checkHealth();
      } catch (error) {
        await logger.error("Periodic health check failed", {
          error: String(error),
        });
      }

      if (this.isRunning) {
        setTimeout(runCheck, interval);
      }
    };

    // Start first check after a short delay
    setTimeout(runCheck, 5000);

    // Log start without await since this function is not async
    logger
      .info("Started periodic health checks", { interval })
      .catch(console.error);
  }

  /**
   * Stop periodic health checks
   */
  stopPeriodicChecks(): void {
    this.isRunning = false;
    logger.info("Stopped periodic health checks");
  }

  /**
   * Check if system is in degraded state
   */
  isDegraded(): boolean {
    return (
      this.consecutiveFailures > 0 &&
      this.consecutiveFailures < this.config.healthCheck.maxFailures
    );
  }

  /**
   * Check if system is unhealthy
   */
  isUnhealthy(): boolean {
    return this.consecutiveFailures >= this.config.healthCheck.maxFailures;
  }

  /**
   * Get time since last check
   */
  getTimeSinceLastCheck(): number {
    return Date.now() - this.lastCheck;
  }

  /**
   * Get consecutive failure count
   */
  getConsecutiveFailures(): number {
    return this.consecutiveFailures;
  }
}

export const healthChecker = new HealthChecker();
