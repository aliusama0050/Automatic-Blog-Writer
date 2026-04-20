import { NextResponse } from "next/server";
import { logger } from "@/utils/logger";
import { ErrorType } from "@/utils/errorHandler";
import puppeteer from "puppeteer-core";
import { getConfig } from "@/config/opalConfig";

export async function GET() {
  try {
    const opalUrl = process.env.OPAL_URL;
    const config = getConfig();

    if (!opalUrl) {
      throw new Error("OPAL_URL environment variable is not set");
    }

    // Test the session by connecting to Chrome and navigating to Opal
    const browser = await puppeteer.connect({
      browserURL: `http://localhost:${config.browser.debuggingPort}`,
    });

    const page = await browser.newPage();

    try {
      // Navigate to Opal with session
      await page.goto(opalUrl, {
        waitUntil: "domcontentloaded",
        timeout: 30000,
      });

      // Check if we're authenticated by looking for sign-in elements
      const signInElement = await page.$('[data-testid="sign-in"]');
      const isAuthenticated = signInElement === null;

      const pageTitle = await page.title();
      const currentUrl = page.url();

      await browser.disconnect();

      return NextResponse.json({
        success: true,
        data: {
          message: isAuthenticated
            ? "Session is valid and authenticated"
            : "Session exists but not authenticated",
          authenticated: isAuthenticated,
          sessionExists: true,
          pageTitle,
          currentUrl,
          signInElementCount: signInElement ? 1 : 0,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      await browser.disconnect();
      throw error;
    }
  } catch (error) {
    await logger.error("Session test failed", {
      error: String(error),
    });

    return NextResponse.json(
      {
        success: false,
        error: `Session test failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
        errorType: ErrorType.UNKNOWN,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
