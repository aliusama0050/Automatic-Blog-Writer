import { Page } from "puppeteer-core";
import { visionAI, VisionResult } from "../services/visionAI";
import { logger } from "./logger";
import { getConfig } from "../config/opalConfig";

export interface InteractionResult {
  success: boolean;
  error?: string;
  elementSelector?: string;
  elementDescription?: string;
  confidence?: number;
  reasoning?: string;
}

export interface ClickOptions {
  timeout?: number;
  retries?: number;
  waitAfter?: number;
}

export interface FillOptions {
  clear?: boolean;
  timeout?: number;
  retries?: number;
}

export interface WaitOptions {
  timeout?: number;
  state?: "visible" | "hidden";
  retries?: number;
}

class AIPageInteractions {
  private config = getConfig();

  /**
   * Vision-based element clicking using screenshot analysis
   */
  async visionClickElement(
    page: Page,
    instruction: string,
    options: ClickOptions = {}
  ): Promise<InteractionResult> {
    const opts = {
      retries: options.retries || 10,
      waitAfter: options.waitAfter || 2000,
    };

    for (let attempt = 1; attempt <= opts.retries; attempt++) {
      try {
        await logger.info(`Vision click attempt ${attempt}`, {
          instruction,
          attemptNumber: attempt,
          totalAttempts: opts.retries,
        });

        // 1) Take screenshot
        const screenshot = await page.screenshot({ encoding: "binary" });

        // 2) Analyze with vision AI
        const analysis = await visionAI.analyzeScreenshotForButton(
          screenshot,
          instruction
        );

        if (!analysis.vision.found || !analysis.reasoning.confident) {
          throw new Error(`Vision failed: ${analysis.reasoning.reasoning}`);
        }

        // 3) Click at coordinates (center of bounding box)
        const coords = analysis.reasoning.adjusted_coords || analysis.vision;
        const clickX = coords.x + (coords.width || 0) / 2;
        const clickY = coords.y + (coords.height || 0) / 2;

        await logger.info("Vision identified element for clicking", {
          x: clickX,
          y: clickY,
          width: coords.width,
          height: coords.height,
          description: analysis.vision.description,
          confidence: analysis.reasoning.confident,
        });

        await page.mouse.click(clickX, clickY);

        // 4) Wait and validate
        await new Promise((resolve) => setTimeout(resolve, opts.waitAfter));

        await logger.info("Vision click completed successfully", {
          success: true,
          attempt,
          confidence: analysis.reasoning.confident ? 0.9 : 0.5,
          totalAttempts: attempt,
        });

        return {
          success: true,
          elementDescription: analysis.vision.description,
          confidence: analysis.reasoning.confident ? 0.9 : 0.5,
        };
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        await logger.warn(`Vision click attempt ${attempt} failed`, {
          instruction,
          error: errorMsg,
          attemptNumber: attempt,
          totalAttempts: opts.retries,
        });

        if (attempt === opts.retries) {
          return {
            success: false,
            error: `Vision click failed after ${opts.retries} attempts: ${errorMsg}`,
          };
        }

        // Progressive wait time - longer waits for later attempts
        const waitTime = Math.min(3000 + attempt * 1500, 12000);
        await logger.info(
          `Waiting ${waitTime}ms before next vision click attempt`,
          {
            attempt,
            nextAttempt: attempt + 1,
          }
        );
        await new Promise((resolve) => setTimeout(resolve, waitTime));
      }
    }

    return {
      success: false,
      error: "Unexpected error in vision click",
    };
  }

  /**
   * Vision-based input filling using screenshot analysis
   */
  async visionFillInput(
    page: Page,
    instruction: string,
    value: string,
    options: FillOptions = {}
  ): Promise<InteractionResult> {
    const opts = {
      retries: options.retries || 10,
      waitAfter: options.waitAfter || 1000,
    };

    for (let attempt = 1; attempt <= opts.retries; attempt++) {
      try {
        await logger.info(`Vision fill attempt ${attempt}`, {
          instruction,
          value,
          attemptNumber: attempt,
          totalAttempts: opts.retries,
        });

        // 1) Take screenshot
        const screenshot = await page.screenshot({ encoding: "binary" });

        // 2) Analyze with vision AI for input field
        const analysis = await visionAI.analyzeScreenshotForInput(
          screenshot,
          instruction
        );

        if (!analysis.vision.found || !analysis.reasoning.confident) {
          throw new Error(
            `Vision failed to find input: ${analysis.reasoning.reasoning}`
          );
        }

        // 3) Click at input field coordinates (center of bounding box)
        const coords = analysis.reasoning.adjusted_coords || analysis.vision;
        const clickX = coords.x + (coords.width || 0) / 2;
        const clickY = coords.y + (coords.height || 0) / 2;

        await logger.info("Vision identified input field", {
          x: clickX,
          y: clickY,
          width: coords.width,
          height: coords.height,
          description: analysis.vision.description,
          confidence: analysis.reasoning.confident,
        });

        // Click on the input field
        await page.mouse.click(clickX, clickY);

        // Wait a moment for the input to be focused
        await new Promise((resolve) => setTimeout(resolve, 500));

        // Clear existing content if needed
        if (options.clear !== false) {
          await page.keyboard.down("Control");
          await page.keyboard.press("KeyA");
          await page.keyboard.up("Control");
          await page.keyboard.press("Delete");
        }

        // Type the value
        await page.keyboard.type(value);

        // Wait after typing
        if (opts.waitAfter > 0) {
          await new Promise((resolve) => setTimeout(resolve, opts.waitAfter));
        }

        await logger.info("Vision fill completed successfully", {
          success: true,
          attempt,
          confidence: analysis.reasoning.confident ? 0.9 : 0.5,
          totalAttempts: attempt,
          valueLength: value.length,
        });

        return {
          success: true,
          elementDescription: analysis.vision.description,
          confidence: analysis.reasoning.confident ? 0.9 : 0.5,
        };
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        await logger.warn(`Vision fill attempt ${attempt} failed`, {
          instruction,
          value,
          error: errorMsg,
          attemptNumber: attempt,
          totalAttempts: opts.retries,
        });

        if (attempt === opts.retries) {
          return {
            success: false,
            error: `Vision fill failed after ${opts.retries} attempts: ${errorMsg}`,
          };
        }

        // Progressive wait time - longer waits for later attempts
        const waitTime = Math.min(3000 + attempt * 1500, 12000);
        await logger.info(
          `Waiting ${waitTime}ms before next vision fill attempt`,
          {
            attempt,
            nextAttempt: attempt + 1,
          }
        );
        await new Promise((resolve) => setTimeout(resolve, waitTime));
      }
    }

    return {
      success: false,
      error: "Unexpected error in vision fill",
    };
  }

  /**
   * Navigate to URL
   */
  async navigateToUrl(page: Page, url: string): Promise<InteractionResult> {
    try {
      await logger.info("Navigating to URL", { url });

      await page.goto(url, {
        waitUntil: "domcontentloaded",
        timeout: this.config.timeouts.navigation,
      });

      // Wait for page to be fully loaded
      try {
        await page.waitForFunction(() => document.readyState === "complete", {
          timeout: 60000,
        });
      } catch (networkError) {
        // Continue even if network timeout occurs
        await logger.warn("Page load timeout, continuing", {
          url,
          error: String(networkError),
        });
      }

      await logger.info("Navigation completed", { url });
      return { success: true };
    } catch (error) {
      await logger.error("Navigation failed", {
        url,
        error: String(error),
      });

      return {
        success: false,
        error: `Navigation failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      };
    }
  }

  /**
   * Wait for processing to complete (vision-enhanced)
   */
  async waitForProcessing(page: Page): Promise<InteractionResult> {
    try {
      await logger.info("Waiting for processing to complete");

      // Take a screenshot and use vision to detect processing indicators
      const screenshot = await page.screenshot({ encoding: "binary" });
      const analysis = await visionAI.analyzeScreenshot(
        screenshot,
        "wait for processing or loading indicators to disappear"
      );

      if (analysis.vision.found) {
        // Still processing, wait a bit more
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }

      await logger.info("Processing completed");
      return { success: true };
    } catch (error) {
      await logger.error("Processing wait failed", {
        error: String(error),
      });

      return {
        success: false,
        error: `Processing wait failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      };
    }
  }

  /**
   * Check for errors on page (vision-enhanced)
   */
  async checkForErrors(page: Page): Promise<string | null> {
    try {
      // Take a screenshot and use vision to detect error messages
      const screenshot = await page.screenshot({ encoding: "binary" });
      const analysis = await visionAI.analyzeScreenshot(
        screenshot,
        "find any error messages or alerts on the page"
      );

      if (analysis.vision.found && analysis.reasoning.confident) {
        await logger.warn("Error detected on page", {
          description: analysis.vision.description,
          confidence: analysis.reasoning.confident,
        });
        return analysis.vision.description;
      }

      return null;
    } catch (error) {
      await logger.error("Error check failed", {
        error: String(error),
      });
      return null;
    }
  }

  /**
   * Handle download (vision-enhanced)
   */
  async handleDownload(page: Page): Promise<InteractionResult> {
    try {
      await logger.info("Handling download");

      // Set up download behavior
      const client = await page.target().createCDPSession();
      await client.send("Page.setDownloadBehavior", {
        behavior: "allow",
        downloadPath: process.env.DOWNLOAD_DIR || "./downloads",
      });

      // Use vision to find and click download button
      const downloadResult = await this.visionClickElement(
        page,
        "click the download button or link"
      );

      if (!downloadResult.success) {
        throw new Error(downloadResult.error);
      }

      await logger.info("Download initiated", {
        description: downloadResult.elementDescription,
        confidence: downloadResult.confidence,
      });

      return { success: true };
    } catch (error) {
      await logger.error("Download handling failed", {
        error: String(error),
      });

      return {
        success: false,
        error: `Download handling failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      };
    }
  }
}

export const aiPageInteractions = new AIPageInteractions();
