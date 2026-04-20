import puppeteer, { Browser, Page } from "puppeteer-core";
import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { RunPayload, ExecutionResult, ExecutionMetrics } from "./types";
import { getConfig } from "./config/opalConfig";
import { logger } from "./utils/logger";
import { aiPageInteractions } from "./utils/aiPageInteractions";
import { errorHandler, ErrorType } from "./utils/errorHandler";
import { browserPool } from "./utils/browserPool";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const OPAL_URL = process.env.OPAL_URL!;
const STORAGE_STATE =
  process.env.STORAGE_STATE || path.join(__dirname, "storageState.json");
const DOWNLOAD_DIR =
  process.env.DOWNLOAD_DIR || path.join(__dirname, "downloads");

export async function runOpalAndDownload(payload: RunPayload): Promise<string> {
  const config = getConfig();
  const metrics = logger.startExecution();

  await logger.info("Starting Opal execution", { payload });

  return await errorHandler.executeWithRetry(
    async () => {
      await fs.mkdir(DOWNLOAD_DIR, { recursive: true });

      // Get page from browser pool
      const page = await browserPool.getPage();

      try {
        // Set up download behavior
        const client = await page.target().createCDPSession();
        await client.send("Page.setDownloadBehavior", {
          behavior: "allow",
          downloadPath: DOWNLOAD_DIR,
        });

        // Start tracing if enabled
        if (config.logging.enableTraces) {
          await page.tracing.start({
            screenshots: true,
            path: "./logs/trace.json",
          });
        }

        // Block resources for performance
        if (
          config.resources.blockImages ||
          config.resources.blockFonts ||
          config.resources.blockAnalytics
        ) {
          await page.setRequestInterception(true);
          page.on("request", (request: any) => {
            const url = request.url();
            const resourceType = request.resourceType();

            if (config.resources.blockImages && resourceType === "image") {
              request.abort();
            } else if (config.resources.blockFonts && resourceType === "font") {
              request.abort();
            } else if (
              config.resources.blockAnalytics &&
              (url.includes("analytics") ||
                url.includes("gtag") ||
                url.includes("google-analytics"))
            ) {
              request.abort();
            } else {
              request.continue();
            }
          });
        }

        // 1) Navigate to Opal app
        const navResult = await aiPageInteractions.navigateToUrl(
          page,
          OPAL_URL
        );
        if (!navResult.success) {
          throw new Error(`Navigation failed: ${navResult.error}`);
        }

        // 2) Click Start button to begin (using vision-based AI agent)
        const startResult = await aiPageInteractions.visionClickElement(
          page,
          "click the start button to begin the process"
        );
        if (!startResult.success) {
          throw new Error(`Start button click failed: ${startResult.error}`);
        }

        // Wait for the page to load after clicking Start (10 seconds as requested)
        await logger.info("Waiting for page to load after Start button click", {
          waitTime: 10000,
        });
        await new Promise((resolve) => setTimeout(resolve, 10000));

        // 3) Fill single text input (combine topic, query, and text)
        const combinedText = [payload.text, payload.topic, payload.query]
          .filter(Boolean)
          .join(" ");

        if (combinedText) {
          const textResult = await aiPageInteractions.visionFillInput(
            page,
            "find the main text input field",
            combinedText
          );
          if (!textResult.success) {
            throw new Error(`Text input failed: ${textResult.error}`);
          }
        }

        // 4) Click submit button
        const submitResult = await aiPageInteractions.visionClickElement(
          page,
          "click the submit or run button to start processing"
        );
        if (!submitResult.success) {
          throw new Error(`Submit button click failed: ${submitResult.error}`);
        }

        // 5) Wait for processing
        const processingResult = await aiPageInteractions.waitForProcessing(
          page
        );
        if (!processingResult.success) {
          throw new Error(`Processing failed: ${processingResult.error}`);
        }

        // 6) Check for errors
        const errorMessage = await aiPageInteractions.checkForErrors(page);
        if (errorMessage) {
          throw new Error(`Opal reported error: ${errorMessage}`);
        }

        // 7) Wait for download button to appear using vision
        await logger.info("Waiting for download button to appear");
        await new Promise((resolve) => setTimeout(resolve, 5000)); // Wait 5 seconds for processing

        // Use vision to check if download button is visible
        const downloadCheckResult = await aiPageInteractions.visionClickElement(
          page,
          "click the download button or link"
        );
        if (!downloadCheckResult.success) {
          throw new Error(
            `Download button not found: ${downloadCheckResult.error}`
          );
        }

        // 8) Handle download
        const downloadResult = await aiPageInteractions.handleDownload(page);
        if (!downloadResult.success) {
          throw new Error(`Download failed: ${downloadResult.error}`);
        }

        // Wait for download to complete (check for file in download directory)
        const downloadPath = await waitForDownload(DOWNLOAD_DIR);

        await logger.info("Opal execution completed successfully", {
          downloadPath,
        });

        return downloadPath;
      } catch (err) {
        // Capture screenshot and trace on error
        await logger.captureScreenshot(page, "execution-error");
        if (config.logging.enableTraces) {
          await page.tracing.stop();
        }
        throw err;
      } finally {
        // Return page to pool
        await browserPool.returnPage(page);
        await logger.flush();
      }
    },
    "Opal execution",
    { payload }
  );
}

/**
 * Wait for download to complete by checking download directory
 */
async function waitForDownload(downloadDir: string): Promise<string> {
  const maxWaitTime = 180000; // 3 minutes
  const checkInterval = 1000; // 1 second
  const startTime = Date.now();

  while (Date.now() - startTime < maxWaitTime) {
    try {
      const files = await fs.readdir(downloadDir);
      const htmlFiles = files.filter((file) => file.endsWith(".html"));

      if (htmlFiles.length > 0) {
        // Return the most recent HTML file
        const fileStats = await Promise.all(
          htmlFiles.map(async (file) => {
            const stat = await fs.stat(path.join(downloadDir, file));
            return { file, mtime: stat.mtime.getTime() };
          })
        );

        const newestFile = fileStats.sort((a, b) => b.mtime - a.mtime)[0];
        return path.join(downloadDir, newestFile.file);
      }
    } catch (error) {
      // Directory might not exist yet, continue waiting
    }

    await new Promise((resolve) => setTimeout(resolve, checkInterval));
  }

  throw new Error("Download timeout - no file found in download directory");
}

/**
 * One-time helper to produce storageState.json:
 *   pnpm run login
 * It opens a headed browser so you can sign in to Google; state is persisted.
 */
if (process.argv.includes("--login")) {
  (async () => {
    const config = getConfig();
    const browser = await puppeteer.connect({
      browserURL: `http://localhost:${config.browser.debuggingPort}`,
    });
    const page = await browser.newPage();

    await page.goto(OPAL_URL, { waitUntil: "domcontentloaded" });
    console.log(
      "Log in to your Google account, complete any 2FA. Press ENTER here when finished."
    );

    process.stdin.resume();
    process.stdin.on("data", async () => {
      console.log(
        `Authentication completed! Chrome profile will maintain session.`
      );
      await browser.disconnect();
      process.exit(0);
    });
  })();
}
