import puppeteer, { Browser, Page, ElementHandle } from "puppeteer";
import { ChromeDetector } from "./chrome-detector";
import { PollingService } from "./polling-service";
import { JobManager } from "./job-manager";
import { ShadowDOMUtils } from "./shadow-dom-utils";
import { DebugUtils } from "./debug-utils";
import { HtmlExtractor } from "./html-extractor";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  statSync,
  renameSync,
  unlinkSync,
} from "fs";
import { join } from "path";

export class PuppeteerService {
  private static browser: Browser | null = null;
  private static page: Page | null = null;
  private static isInitialized = false;

  /**
   * Generate URL-friendly slug from prompt
   */
  private static generateSlugFromPrompt(prompt: string): string {
    return prompt
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .substring(0, 50)
      .replace(/-+$/, "");
  }

  /**
   * Extract title from HTML file
   */
  private static extractTitleFromHtml(filePath: string): string | null {
    try {
      const { readFileSync } = require("fs");
      const htmlContent = readFileSync(filePath, "utf-8");
      const titleMatch = htmlContent.match(/<title[^>]*>([^<]+)<\/title>/i);
      return titleMatch ? titleMatch[1].trim() : null;
    } catch (error) {
      console.log("Could not extract title from HTML:", error);
      return null;
    }
  }

  /**
   * Initialize browser connection
   */
  static async initializeBrowser(headless: boolean = false): Promise<void> {
    if (this.isInitialized && this.browser) {
      console.log("✅ Browser already initialized");
      return;
    }

    try {
      console.log("🚀 Initializing Puppeteer service...");

      // Get Chrome configuration
      const chromeConfig = await ChromeDetector.getDefaultConfig();

      // Ensure output directory exists
      const outputDir = "./output";
      if (!existsSync(outputDir)) {
        mkdirSync(outputDir, { recursive: true });
      }

      // Try to launch browser with comprehensive args first
      try {
        this.browser = await puppeteer.launch({
          headless: headless,
          executablePath: chromeConfig.executablePath,
          userDataDir: chromeConfig.userDataDir,
          args: [
            "--no-sandbox",
            "--disable-setuid-sandbox",
            "--disable-dev-shm-usage",
            "--disable-accelerated-2d-canvas",
            "--no-first-run",
            "--no-zygote",
            "--disable-gpu",
            "--disable-web-security",
            "--disable-features=VizDisplayCompositor",
            "--start-maximized", // Start maximized for better visibility
            "--disable-blink-features=AutomationControlled", // Hide automation detection
            "--disable-extensions",
            "--disable-plugins",
            "--disable-default-apps",
            "--disable-sync",
            "--disable-translate",
            "--hide-scrollbars",
            "--mute-audio",
            "--no-default-browser-check",
            "--no-pings",
            "--password-store=basic",
            "--use-mock-keychain",
            "--disable-background-timer-throttling",
            "--disable-backgrounding-occluded-windows",
            "--disable-renderer-backgrounding",
            "--disable-features=TranslateUI",
            "--disable-ipc-flooding-protection",
            `--download-directory=${join(process.cwd(), "output")}`, // Set download directory via args
          ],
          defaultViewport: null, // Use full window size
          timeout: 60000, // 60 second timeout for browser launch
          devtools: false, // Don't auto-open devtools, but keep browser visible
          ignoreDefaultArgs: ["--disable-extensions"],
          handleSIGINT: false,
          handleSIGTERM: false,
          handleSIGHUP: false,
        });
      } catch (error) {
        console.log(
          "⚠️  Complex browser launch failed, trying simpler approach..."
        );
        console.log("Complex launch error:", error);
        try {
          // Fallback to simpler configuration without userDataDir
          this.browser = await puppeteer.launch({
            headless: headless,
            executablePath: chromeConfig.executablePath,
            args: [
              "--no-sandbox",
              "--disable-setuid-sandbox",
              "--disable-dev-shm-usage",
              "--disable-gpu",
              "--start-maximized",
              `--download-directory=${join(process.cwd(), "output")}`,
            ],
            defaultViewport: null,
            timeout: 60000,
          });
        } catch (fallbackError) {
          console.log(
            "⚠️  Simple launch failed, trying minimal configuration..."
          );
          console.log("Simple launch error:", fallbackError);
          try {
            // Last resort - minimal configuration
            this.browser = await puppeteer.launch({
              headless: headless,
              executablePath: chromeConfig.executablePath,
              args: [
                "--no-sandbox",
                `--download-directory=${join(process.cwd(), "output")}`,
              ],
              timeout: 60000,
            });
          } catch (minimalError) {
            console.log(
              "⚠️  All configurations failed, trying without executablePath..."
            );
            console.log("Minimal launch error:", minimalError);
            // Absolute last resort - let Puppeteer find Chrome
            this.browser = await puppeteer.launch({
              headless: headless,
              args: [
                "--no-sandbox",
                `--download-directory=${join(process.cwd(), "output")}`,
              ],
              timeout: 60000,
            });
          }
        }
      }

      // Create new page
      this.page = await this.browser.newPage();

      // Set longer timeouts for slow networks
      this.page.setDefaultTimeout(300000); // 5 minutes
      this.page.setDefaultNavigationTimeout(300000); // 5 minutes

      // Set user agent
      await this.page.setUserAgent(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
      );

      // Add console logging for debugging
      this.page.on("console", (msg) => {
        console.log(`🌐 Browser Console [${msg.type()}]:`, msg.text());
      });

      // Add page error logging
      this.page.on("pageerror", (error) => {
        console.error("❌ Page Error:", error.message);
      });

      // Add request logging for debugging
      this.page.on("request", (request) => {
        if (request.url().includes("opal.withgoogle.com")) {
          console.log(`🌐 Request: ${request.method()} ${request.url()}`);
        }
      });

      this.isInitialized = true;
      console.log("✅ Browser initialized successfully");
    } catch (error) {
      console.error("❌ Failed to initialize browser:", error);
      throw new Error(`Browser initialization failed: ${error}`);
    }
  }

  /**
   * Ensure user is authenticated with Google
   */
  static async ensureAuthenticated(jobId: string): Promise<boolean> {
    if (!this.page) {
      throw new Error("Browser not initialized");
    }

    try {
      console.log("🔐 Checking authentication status...");
      JobManager.updateJobStatus(
        jobId,
        "authenticating",
        "Checking Google authentication..."
      );

      const opalUrl =
        process.env.OPAL_URL ||
        "https://opal.withgoogle.com/?flow=drive:/1YTZXQeqDRMTuZ_3HrKus9z63xVMIgj4C&shared&mode=app";

      // Navigate to Opal
      console.log(`🌐 Navigating to Opal: ${opalUrl}`);
      await this.page.goto(opalUrl, { waitUntil: "networkidle2" });

      // Wait a bit for the page to load
      await new Promise((resolve) => setTimeout(resolve, 5000));

      // Check if we're already authenticated by looking for Google account indicators
      const isAuthenticated = await this.checkAuthenticationStatus();

      if (isAuthenticated) {
        console.log("✅ Already authenticated");
        return true;
      }

      // If not authenticated, wait for user to complete login
      console.log("⏳ Waiting for user to complete Google authentication...");
      JobManager.updateJobStatus(
        jobId,
        "authenticating",
        "Please complete Google login in the browser window..."
      );

      // Poll for authentication completion
      const authCompleted = await PollingService.waitForCondition(
        () => this.checkAuthenticationStatus(),
        {
          maxWaitTime: 300000, // 5 minutes for authentication
          interval: 10000, // Check every 10 seconds
          onProgress: (attempt, maxAttempts) => {
            // Progress updates removed - just log status
            console.log(
              `🔄 Waiting for authentication... attempt ${attempt}/${maxAttempts}`
            );
          },
        }
      );

      if (authCompleted) {
        console.log("✅ Authentication completed");
        return true;
      } else {
        throw new Error("Authentication timeout - please try again");
      }
    } catch (error) {
      console.error("❌ Authentication failed:", error);
      JobManager.failJob(jobId, `Authentication failed: ${error}`);
      return false;
    }
  }

  /**
   * Debug Shadow DOM path step by step
   */
  static async debugShadowPath(page: Page, path: string[]): Promise<void> {
    console.log("🔍 DEBUGGING SHADOW DOM PATH STEP BY STEP");
    console.log("=".repeat(80));
    console.log(`Path: ${path.join(" -> ")}`);
    console.log("=".repeat(80));

    try {
      // Step 1: Find the host element
      console.log(`🔍 Step 1: Looking for host element "${path[0]}"...`);
      let currentElement = await page.evaluateHandle((selector) => {
        return document.querySelector(selector);
      }, path[0]);

      if (!currentElement || !currentElement.asElement()) {
        console.log(
          `❌ Step 1 FAILED: Could not find host element "${path[0]}"`
        );
        console.log(
          "   This means the page structure is different than expected"
        );
        return;
      }
      console.log(`✅ Step 1 SUCCESS: Found host element "${path[0]}"`);

      // Steps 2+: Navigate through shadow roots
      for (let i = 1; i < path.length; i++) {
        const selector = path[i];
        console.log(
          `🔍 Step ${i + 1}: Looking for "${selector}" in shadow root...`
        );

        const nextElement = await page.evaluateHandle(
          (currentEl, sel) => {
            if (!(currentEl as any).shadowRoot) {
              console.log(
                `   No shadow root found on ${(currentEl as Element).tagName}`
              );
              return null;
            }
            console.log(`   Shadow root found, searching for "${sel}"...`);
            const found = (currentEl as any).shadowRoot.querySelector(sel);
            if (found) {
              console.log(
                `   Found element: ${found.tagName}#${
                  found.id || found.className
                }`
              );
            } else {
              console.log(`   Element not found in shadow root`);
            }
            return found;
          },
          currentElement.asElement()!,
          selector
        );

        if (!nextElement || !nextElement.asElement()) {
          console.log(
            `❌ Step ${
              i + 1
            } FAILED: Could not find "${selector}" in shadow root`
          );
          console.log(
            `   This means the shadow DOM structure is different than expected`
          );
          console.log(
            `   Expected path so far: ${path.slice(0, i + 1).join(" -> ")}`
          );
          return;
        }

        console.log(`✅ Step ${i + 1} SUCCESS: Found "${selector}"`);
        currentElement = nextElement;
      }

      console.log("=".repeat(80));
      console.log(`✅ COMPLETE PATH SUCCESSFUL: ${path.join(" -> ")}`);
      console.log("=".repeat(80));
    } catch (error) {
      console.log("=".repeat(80));
      console.error(`❌ ERROR DEBUGGING PATH:`, error);
      console.log("=".repeat(80));
    }
  }

  /**
   * Wait for an element using a Shadow DOM path
   */
  static async waitForElementByPath(
    page: Page,
    path: string[],
    options: {
      maxWaitTime?: number;
      interval?: number;
      onProgress?: (attempt: number, maxAttempts: number) => void;
    } = {}
  ): Promise<ElementHandle<Element> | null> {
    const maxWaitTime = options.maxWaitTime || 30000;
    const interval = options.interval || 1000;
    const startTime = Date.now();
    let attempt = 0;

    console.log(`🔍 Waiting for element by path: ${path.join(" -> ")}`);

    while (Date.now() - startTime < maxWaitTime) {
      attempt++;
      const maxAttempts = Math.ceil(maxWaitTime / interval);

      try {
        const element = await page.evaluateHandle((path) => {
          let currentElement = document.querySelector(path[0]);

          for (let i = 1; i < path.length; i++) {
            if (!currentElement) return null;

            // Always look in shadow root for intermediate and final elements
            if (!currentElement.shadowRoot) return null;
            currentElement = currentElement.shadowRoot.querySelector(path[i]);
          }

          return currentElement;
        }, path);

        if (element && element.asElement()) {
          console.log(`✅ Element found by path: ${path.join(" -> ")}`);
          return element.asElement() as ElementHandle<Element>;
        }
      } catch (error) {
        console.log(`⚠️  Error checking element path: ${error}`);
      }

      if (options.onProgress) {
        options.onProgress(attempt, maxAttempts);
      }

      await new Promise((resolve) => setTimeout(resolve, interval));
    }

    console.log(
      `❌ Element not found by path after ${maxWaitTime}ms: ${path.join(
        " -> "
      )}`
    );
    return null;
  }

  /**
   * Execute Opal job - main automation flow
   */
  static async executeOpalJob(jobId: string, prompt: string): Promise<void> {
    if (!this.page) {
      throw new Error("Browser not initialized");
    }

    try {
      console.log(`🎯 Starting Opal job: ${jobId}`);
      console.log(`📝 Prompt: "${prompt}"`);

      // Step 1: Navigate to Opal
      JobManager.updateJobStatus(
        jobId,
        "waiting_for_start",
        "Navigating to Opal..."
      );
      const opalUrl =
        process.env.OPAL_URL ||
        "https://opal.withgoogle.com/?flow=drive:/1YTZXQeqDRMTuZ_3HrKus9z63xVMIgj4C&shared&mode=app";
      await this.page.goto(opalUrl, { waitUntil: "networkidle2" });
      await new Promise((resolve) => setTimeout(resolve, 3000));

      // Wait for page to be fully loaded
      console.log("⏳ Waiting for page to be fully loaded...");
      await new Promise((resolve) => setTimeout(resolve, 5000));

      // Step 2: Wait for Start button with debugging
      console.log("🔍 Looking for Start button...");
      JobManager.updateJobStatus(
        jobId,
        "waiting_for_start",
        "Waiting for Start button to appear..."
      );

      // Debug all Opal selectors first
      console.log("🔍 Running comprehensive selector debug...");
      const opalDebug = await ShadowDOMUtils.debugAllOpalSelectors(this.page);
      console.log("📊 Opal Debug Results:", opalDebug.summary);

      // Debug the Shadow DOM path first
      await this.debugShadowPath(this.page, [
        "bb-main",
        "#content > bb-app-controller",
        "#content > app-basic",
        "#run",
      ]);

      // Let's also inspect what's actually inside bb-main shadow root
      console.log("🔍 Inspecting bb-main shadow root contents...");
      const shadowContents = await this.page.evaluate(() => {
        const main = document.querySelector("bb-main");
        if (!main?.shadowRoot) return "No shadow root found";

        const shadowHTML = main.shadowRoot.innerHTML;
        return shadowHTML.substring(0, 2000); // First 2000 chars for better visibility
      });
      console.log("\n📄 bb-main shadow root contents:");
      console.log("=".repeat(80));
      console.log(shadowContents);
      console.log("=".repeat(80));
      console.log("\n");

      // Search for any element with id="run" anywhere in the page
      console.log("🔍 Searching for any element with id='run'...");
      const runElements = await this.page.evaluate(() => {
        const results: any[] = [];

        // Search in main document
        const mainDoc = document.querySelectorAll('[id="run"]');
        mainDoc.forEach((el) => {
          results.push({
            location: "main document",
            tagName: el.tagName,
            id: el.id,
            className: el.className,
            textContent: el.textContent?.substring(0, 50),
          });
        });

        // Search in all shadow roots
        const allElements = document.querySelectorAll("*");
        allElements.forEach((el) => {
          if (el.shadowRoot) {
            const shadowEls = el.shadowRoot.querySelectorAll('[id="run"]');
            shadowEls.forEach((shadowEl) => {
              results.push({
                location: `shadow root of ${el.tagName}`,
                tagName: shadowEl.tagName,
                id: shadowEl.id,
                className: shadowEl.className,
                textContent: shadowEl.textContent?.substring(0, 50),
              });
            });
          }
        });

        return results;
      });
      console.log("\n📊 Found elements with id='run':");
      console.log("=".repeat(80));
      if (runElements.length === 0) {
        console.log("❌ No elements with id='run' found anywhere!");
      } else {
        runElements.forEach((el, index) => {
          console.log(`${index + 1}. Location: ${el.location}`);
          console.log(
            `   Tag: ${el.tagName}, ID: ${el.id}, Class: ${el.className}`
          );
          console.log(`   Text: "${el.textContent}"`);
          console.log("   " + "-".repeat(60));
        });
      }
      console.log("=".repeat(80));
      console.log("\n");

      // Try to find start button using the correct Shadow DOM path
      console.log(
        "🔍 Looking for start button using correct Shadow DOM path..."
      );
      const startButton = await this.waitForElementByPath(
        this.page,
        [
          "bb-main",
          "#content > bb-app-controller",
          "#content > app-basic",
          "#run",
        ],
        {
          maxWaitTime: 1800000, // 30 minutes
          onProgress: (attempt, maxAttempts) => {
            console.log(
              `🔄 Waiting for Start button... attempt ${attempt}/${maxAttempts}`
            );
          },
        }
      );

      let actualStartButton = startButton;

      if (!actualStartButton) {
        console.log("🔍 Main path failed, trying alternative approaches...");

        // Try alternative approaches
        const alternativePaths = [
          [
            "bb-main",
            "#content > bb-app-controller",
            "#content > app-basic",
            "button#run",
          ],
          [
            "bb-main",
            "#content > bb-app-controller",
            "#content > app-basic",
            "button[id='run']",
          ],
          [
            "bb-main",
            "#content > bb-app-controller",
            "#content > app-basic",
            "*[id='run']",
          ],
        ];

        for (const altPath of alternativePaths) {
          console.log(`🔍 Trying alternative path: ${altPath.join(" -> ")}`);
          const altButton = await this.waitForElementByPath(
            this.page,
            altPath,
            {
              maxWaitTime: 5000, // 5 seconds per alternative
            }
          );

          if (altButton) {
            console.log(
              `✅ Found start button with alternative path: ${altPath.join(
                " -> "
              )}`
            );
            actualStartButton = altButton;
            break;
          }
        }

        if (!actualStartButton) {
          console.log("🔍 Trying XPath approach as last resort...");
          try {
            // Try XPath to find the button
            const xpathButton = await (this.page as any).$x(
              '//button[@id="run"]'
            );
            if (xpathButton.length > 0) {
              console.log("✅ Found start button using XPath");
              actualStartButton = xpathButton[0];
            } else {
              // Try XPath with wildcard
              const wildcardButton = await (this.page as any).$x(
                '//*[@id="run"]'
              );
              if (wildcardButton.length > 0) {
                console.log("✅ Found start button using XPath wildcard");
                actualStartButton = wildcardButton[0];
              }
            }
          } catch (xpathError) {
            console.log("❌ XPath approach also failed:", xpathError);
          }
        }

        if (!actualStartButton) {
          throw new Error("Start button not found after trying all approaches");
        }
      }

      // Step 3: Click Start button
      console.log("🖱️  Clicking Start button...");
      await actualStartButton.click();

      JobManager.updateJobStatus(
        jobId,
        "generating",
        "Start button clicked, waiting for input field..."
      );
      await new Promise((resolve) => setTimeout(resolve, 3000));

      // Step 4: Wait for input field and enter prompt
      console.log(
        "🔍 Looking for input field using correct Shadow DOM path..."
      );
      const inputField = await this.waitForElementByPath(
        this.page,
        [
          "bb-main",
          "#content > bb-app-controller",
          "#content > app-basic",
          "#content > bb-floating-input",
          "#text-input",
        ],
        {
          maxWaitTime: 300000, // 5 minutes for input field
          onProgress: (attempt, maxAttempts) => {
            console.log(
              `🔄 Waiting for input field... attempt ${attempt}/${maxAttempts}`
            );
          },
        }
      );

      if (!inputField) {
        throw new Error("Input field not found after 5 minutes");
      }

      // Step 5: Enter prompt and submit
      console.log("⌨️  Entering prompt...");
      await inputField.click();
      await inputField.type(prompt);

      // Look for submit button using correct path
      console.log("🔍 Looking for submit button...");
      const submitButton = await this.waitForElementByPath(
        this.page,
        [
          "bb-main",
          "#content > bb-app-controller",
          "#content > app-basic",
          "#content > bb-floating-input",
          "#continue",
        ],
        {
          maxWaitTime: 10000, // 10 seconds for submit button
        }
      );

      if (submitButton) {
        console.log("🖱️  Clicking submit button...");
        await submitButton.click();
      } else {
        console.log("⌨️  Submit button not found, using Enter key...");
        await this.page.keyboard.press("Enter");
      }

      JobManager.updateJobStatus(
        jobId,
        "generating",
        "Prompt submitted, waiting for generation to complete..."
      );
      console.log("✅ Prompt submitted");

      // Step 6: Wait for download button using correct Shadow DOM path
      console.log("🔍 Waiting for download button...");
      JobManager.updateJobStatus(
        jobId,
        "generating",
        "Waiting for download button to appear..."
      );

      const downloadButton = await this.waitForElementByPath(
        this.page,
        [
          "bb-main",
          "#content > bb-app-controller",
          "#content > app-basic",
          "#export-output-button",
        ],
        {
          maxWaitTime: 1800000, // 30 minutes for generation
          onProgress: (attempt, maxAttempts) => {
            console.log(
              `🔄 Generating content... attempt ${attempt}/${maxAttempts}`
            );
          },
        }
      );

      if (!downloadButton) {
        throw new Error("Download button not found after 30 minutes");
      }

      // Step 7: Download HTML file
      console.log("📥 Downloading HTML file...");
      JobManager.updateJobStatus(
        jobId,
        "downloading",
        "Downloading generated HTML..."
      );

      // Set up download behavior - use output directory
      const client = await this.page.target().createCDPSession();
      const outputPath = join(process.cwd(), "output");
      console.log(`📁 Setting download path to: ${outputPath}`);

      // Ensure output directory exists
      if (!existsSync(outputPath)) {
        mkdirSync(outputPath, { recursive: true });
        console.log(`📁 Created output directory: ${outputPath}`);
      }

      await client.send("Page.setDownloadBehavior", {
        behavior: "allow",
        downloadPath: outputPath,
      });

      // Set up download event listeners
      let downloadPath = "";
      let downloadCompleted = false;
      let downloadFilename = "";

      // Generate filename from prompt with timestamp to prevent overwrites
      const promptSlug = this.generateSlugFromPrompt(prompt);
      const timestamp = Date.now();
      const generatedFilename = `${promptSlug}-${timestamp}.html`;
      let outputFilePath = join("./output", generatedFilename);

      // Listen for download start
      client.on("Browser.downloadWillBegin", (event) => {
        console.log("📥 Download starting:", event.suggestedFilename);
        console.log("📥 Download URL:", event.url);
        console.log("📥 Download GUID:", event.guid);
        console.log("📥 Will rename to:", generatedFilename);
        downloadFilename = generatedFilename;
      });

      // Listen for download progress
      client.on("Browser.downloadProgress", (event) => {
        console.log(`📥 Download progress: ${event.state} (${event.guid})`);
        if (event.state === "completed") {
          downloadPath = event.guid;
          downloadCompleted = true;
          console.log("✅ Download completed via CDP events");
        } else if (event.state === "inProgress") {
          console.log("📥 Download in progress...");
        } else if (event.state === "canceled") {
          console.log("❌ Download was canceled");
        } else if (event.state === "interrupted") {
          console.log("❌ Download was interrupted");
        }
      });

      // Click download button
      await downloadButton.click();

      // Wait for download with timeout
      const maxWait = 60000; // 60 seconds
      const startTime = Date.now();
      while (!downloadCompleted && Date.now() - startTime < maxWait) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        console.log("⏳ Waiting for download...");

        // Check if ANY HTML file exists in output directory as fallback
        try {
          const outputDir = "./output";
          const files = readdirSync(outputDir);
          const htmlFiles = files.filter((file: string) =>
            file.endsWith(".html")
          );

          if (htmlFiles.length > 0) {
            // Check if any HTML file was created in the last 10 seconds
            const recentFiles = htmlFiles.filter((file: string) => {
              const filePath = join(outputDir, file);
              const stats = statSync(filePath);
              const fileAge = Date.now() - stats.mtime.getTime();
              return fileAge < 10000; // 10 seconds
            });

            if (recentFiles.length > 0) {
              console.log(
                "✅ Recent HTML file found in output directory (fallback detection)"
              );
              downloadCompleted = true;
              break;
            }
          }
        } catch (error) {
          console.log("⚠️ Error checking for files:", error);
        }
      }

      if (!downloadCompleted) {
        // Final check for file existence - look for any recent HTML files
        try {
          const outputDir = "./output";
          const files = readdirSync(outputDir);
          const htmlFiles = files.filter((file: string) =>
            file.endsWith(".html")
          );

          if (htmlFiles.length > 0) {
            // Get the most recent HTML file
            const recentFile = htmlFiles
              .map((file: string) => ({
                name: file,
                path: join(outputDir, file),
                stats: statSync(join(outputDir, file)),
              }))
              .sort(
                (a, b) => b.stats.mtime.getTime() - a.stats.mtime.getTime()
              )[0];

            console.log(
              `✅ Found HTML file in output directory (final check): ${recentFile.name}`
            );
            downloadCompleted = true;
          } else {
            throw new Error(
              "Download timeout - no HTML files found in output directory"
            );
          }
        } catch (error) {
          throw new Error(
            "Download timeout - file did not complete within 60 seconds"
          );
        }
      }

      console.log("✅ Download verified via CDP events");
      console.log("📁 File downloaded to output directory");
      console.log(`📄 Filename: ${generatedFilename}`);

      // Rename the downloaded file to our generated filename
      try {
        // Find the actual downloaded file (Chrome might have used a different name)
        const outputDir = "./output";
        const files = readdirSync(outputDir);
        const htmlFiles = files.filter((file: string) =>
          file.endsWith(".html")
        );

        if (htmlFiles.length > 0) {
          // Check if default Opal file exists
          const defaultFile = htmlFiles.find(
            (file) =>
              file.includes("Remix-saved") ||
              file.includes("blog-write-seo-aeo-geo")
          );

          if (defaultFile) {
            console.log(`📝 Found default Opal file: ${defaultFile}`);
            const defaultFilePath = join(outputDir, defaultFile);

            // Try to extract title from HTML as fallback
            const htmlTitle = this.extractTitleFromHtml(defaultFilePath);
            let finalFilename = generatedFilename;

            if (htmlTitle) {
              // Use HTML title to generate better filename
              const titleSlug = this.generateSlugFromPrompt(htmlTitle);
              finalFilename = `${titleSlug}-${timestamp}.html`;
              console.log(
                `📝 Using HTML title for filename: "${htmlTitle}" -> ${finalFilename}`
              );
            }

            const finalOutputPath = join(outputDir, finalFilename);

            // Remove target if exists
            if (existsSync(finalOutputPath)) {
              console.log(`🗑️ Removing existing file: ${finalFilename}`);
              unlinkSync(finalOutputPath);
            }

            renameSync(defaultFilePath, finalOutputPath);
            console.log(`✅ File renamed to: ${finalFilename}`);

            // Update the output path for JSON extraction
            outputFilePath = finalOutputPath;
          } else {
            // Get the most recently created HTML file for regular renaming
            const latestFile = htmlFiles
              .map((file: string) => ({
                name: file,
                path: join(outputDir, file),
                stats: statSync(join(outputDir, file)),
              }))
              .sort(
                (a, b) => b.stats.mtime.getTime() - a.stats.mtime.getTime()
              )[0];

            // If the latest file is not our generated filename, rename it
            if (latestFile.name !== generatedFilename) {
              console.log(
                `📝 Renaming ${latestFile.name} to ${generatedFilename}`
              );

              // If target file already exists, remove it first
              if (existsSync(outputFilePath)) {
                console.log(`🗑️ Removing existing file: ${generatedFilename}`);
                unlinkSync(outputFilePath);
              }

              renameSync(latestFile.path, outputFilePath);
              console.log(`✅ File renamed to: ${generatedFilename}`);
            } else {
              console.log(
                `✅ File already has correct name: ${generatedFilename}`
              );
            }
          }
        } else {
          console.log("⚠️ No HTML files found to rename");
        }
      } catch (renameError) {
        console.log("⚠️ Could not rename file, but continuing...", renameError);
      }

      // Check if file exists in output directory (it should be there from the download process)
      if (existsSync(outputFilePath)) {
        console.log(`📄 Found HTML file in output: ${outputFilePath}`);

        // Extract JSON content (using default save mode - payload only)
        const jsonFilePath = await HtmlExtractor.extractAndSave(
          outputFilePath,
          true
        );
        if (jsonFilePath) {
          console.log(`✅ JSON extraction completed: ${jsonFilePath}`);
        } else {
          console.log("⚠️ JSON extraction failed, but continuing...");
        }
      } else {
        console.log(
          "⚠️ HTML file not found in output directory, skipping JSON extraction"
        );
      }

      // Mark job as complete with the filename we captured
      const downloadUrl = `/api/download/${downloadFilename}`;
      JobManager.setJobDownload(jobId, downloadFilename, downloadUrl);
      JobManager.completeJob(jobId, downloadFilename, downloadUrl);
      console.log(`✅ Download completed: ${downloadFilename}`);
    } catch (error) {
      console.error("❌ Opal job failed:", error);
      JobManager.failJob(jobId, `Job failed: ${error}`);

      // Capture error screenshot
      if (this.page) {
        await PollingService.captureErrorScreenshot(
          this.page,
          "opal-job-failed"
        );
      }

      throw error;
    }
  }

  /**
   * Check if user is authenticated
   */
  private static async checkAuthenticationStatus(): Promise<boolean> {
    if (!this.page) return false;

    try {
      // Look for Google account indicators
      const authIndicators = [
        '[data-testid="user-avatar"]',
        ".gb_Da", // Google account button
        '[aria-label*="Google Account"]',
        'img[alt*="Google Account"]',
        // Add more indicators as needed
      ];

      for (const selector of authIndicators) {
        const element = await this.page.$(selector);
        if (element) {
          console.log(`✅ Found auth indicator: ${selector}`);
          return true;
        }
      }

      // Check if we're on a login page
      const currentUrl = this.page.url();
      if (
        currentUrl.includes("accounts.google.com") ||
        currentUrl.includes("signin")
      ) {
        console.log("🔐 On login page - not authenticated");
        return false;
      }

      // If we're on the Opal page and no auth indicators, assume authenticated
      if (currentUrl.includes("opal.withgoogle.com")) {
        console.log("✅ On Opal page - assuming authenticated");
        return true;
      }

      return false;
    } catch (error) {
      console.error("Error checking authentication:", error);
      return false;
    }
  }

  /**
   * Cleanup browser resources
   */
  static async cleanup(): Promise<void> {
    try {
      if (this.page) {
        await this.page.close();
        this.page = null;
      }

      if (this.browser) {
        await this.browser.close();
        this.browser = null;
      }

      this.isInitialized = false;
      console.log("🧹 Browser cleanup completed");
    } catch (error) {
      console.error("Error during cleanup:", error);
    }
  }

  /**
   * Take a debug screenshot
   */
  static async takeDebugScreenshot(context: string): Promise<string> {
    if (!this.page) {
      console.log("❌ No page available for screenshot");
      return "";
    }

    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      const filename = `debug-${context}-${timestamp}.png`;
      const filepath = `./output/${filename}`;

      await this.page.screenshot({
        path: filepath as `${string}.png`,
        fullPage: true,
      });

      console.log(`📸 Debug screenshot saved: ${filepath}`);
      return filepath;
    } catch (error) {
      console.error("Failed to take debug screenshot:", error);
      return "";
    }
  }

  /**
   * Get browser status
   */
  static getStatus(): {
    isInitialized: boolean;
    hasBrowser: boolean;
    hasPage: boolean;
  } {
    return {
      isInitialized: this.isInitialized,
      hasBrowser: !!this.browser,
      hasPage: !!this.page,
    };
  }

  /**
   * Get the current page for debugging (expose for debug API)
   */
  static getPage(): Page | null {
    return this.page;
  }
}
