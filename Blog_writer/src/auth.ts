#!/usr/bin/env tsx

import "dotenv/config";
import puppeteer from "puppeteer-core";
import * as fs from "fs/promises";
import * as path from "path";
import { logger } from "./utils/logger";
import { getConfig } from "./config/opalConfig";

async function authenticateWithGoogle() {
  const opalUrl = process.env.OPAL_URL;
  const config = getConfig();

  if (!opalUrl) {
    console.error("❌ OPAL_URL environment variable is not set");
    console.log("Please set OPAL_URL in your .env file");
    process.exit(1);
  }

  console.log("🚀 Starting Google Opal authentication...");
  console.log(`📍 Opal URL: ${opalUrl}`);
  console.log(
    `🔗 Connecting to Chrome at port ${config.browser.debuggingPort}`
  );

  try {
    // Connect to remote Chrome instance
    const browser = await puppeteer.connect({
      browserURL: `http://localhost:${config.browser.debuggingPort}`,
    });

    const page = await browser.newPage();

    console.log("🌐 Opening Opal in browser...");
    await page.goto(opalUrl, {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });

    console.log(
      "👤 Please complete Google authentication in the browser window"
    );
    console.log("⏳ Waiting for authentication to complete...");
    console.log(
      "📝 After logging in, press ENTER in this terminal to continue..."
    );

    // Wait for user to press Enter instead of automatic detection
    await new Promise<void>((resolve) => {
      process.stdin.once("data", () => {
        resolve();
      });
    });

    console.log("✅ Authentication completed successfully!");
    console.log("💾 Session will be maintained by Chrome profile");

    await browser.disconnect();

    console.log("🎉 Ready to use Opal!");
  } catch (error) {
    console.error("❌ Authentication failed:", error);
    console.log(
      "\n💡 Make sure Chrome is running with remote debugging enabled:"
    );
    console.log(
      `   chrome.exe --remote-debugging-port=${config.browser.debuggingPort} --user-data-dir="${config.browser.userDataDir}"`
    );
    process.exit(1);
  }
}

// Run authentication
authenticateWithGoogle().catch((error) => {
  console.error("❌ Unexpected error:", error);
  process.exit(1);
});
