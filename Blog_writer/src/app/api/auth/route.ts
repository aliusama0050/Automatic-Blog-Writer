import { NextRequest, NextResponse } from "next/server";
import { logger } from "@/utils/logger";
import { ErrorType } from "@/utils/errorHandler";
import puppeteer from "puppeteer-core";
import { getConfig } from "@/config/opalConfig";

export async function POST() {
  try {
    await logger.info("Starting Google authentication process");

    const opalUrl = process.env.OPAL_URL;
    if (!opalUrl) {
      throw new Error("OPAL_URL environment variable is not set");
    }

    const config = getConfig();

    // Connect to remote Chrome instance
    const browser = await puppeteer.connect({
      browserURL: `http://localhost:${config.browser.debuggingPort}`,
    });

    const page = await browser.newPage();

    try {
      // Navigate to Opal
      await page.goto(opalUrl, {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });

      await logger.info("Browser opened for authentication", {
        url: opalUrl,
        message: "Please complete Google authentication in the browser window",
      });

      // Wait for user to complete authentication
      await page.waitForFunction(
        () => {
          const url = window.location.href;
          return (
            url.includes("accounts.google.com") ||
            url.includes("opal.google.com") ||
            document.querySelector('[data-testid="sign-in"]') === null
          );
        },
        { timeout: 300000 }
      ); // 5 minutes timeout

      // Wait a bit more for any final redirects
      await new Promise((resolve) => setTimeout(resolve, 5000));

      await browser.disconnect();

      await logger.info("Authentication completed successfully", {
        finalUrl: page.url(),
      });

      return NextResponse.json({
        success: true,
        data: {
          message: "Google authentication completed successfully",
          finalUrl: page.url(),
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      await browser.disconnect();
      throw error;
    }
  } catch (error) {
    await logger.error("Authentication failed", {
      error: String(error),
    });

    return NextResponse.json(
      {
        success: false,
        error: `Authentication failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
        errorType: ErrorType.AUTHENTICATION,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    await logger.info("Clearing session from API");

    return NextResponse.json({
      success: true,
      data: {
        message: "Session is managed by Chrome profile - no action needed",
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    await logger.error("Session clearing failed", {
      error: String(error),
    });

    return NextResponse.json(
      {
        success: false,
        error: "Failed to clear session storage",
        errorType: ErrorType.UNKNOWN,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const config = getConfig();

    // Test Chrome connection
    let isConnected = false;
    let isAuthenticated = false;

    try {
      const browser = await puppeteer.connect({
        browserURL: `http://localhost:${config.browser.debuggingPort}`,
      });

      const page = await browser.newPage();
      await page.goto(process.env.OPAL_URL || "", {
        waitUntil: "domcontentloaded",
        timeout: 10000,
      });

      const signInElement = await page.$('[data-testid="sign-in"]');
      isAuthenticated = signInElement === null;
      isConnected = true;

      await browser.disconnect();
    } catch (err) {
      // Chrome not running or not accessible
    }

    return NextResponse.json({
      success: true,
      data: {
        exists: isConnected,
        isValid: isConnected,
        cookiesCount: 0, // Not applicable with Chrome profile
        hasGoogleAuth: isAuthenticated,
        path: "Chrome Profile",
        status: isAuthenticated
          ? "authenticated"
          : isConnected
          ? "not_authenticated"
          : "chrome_not_running",
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    await logger.error("Failed to get session info", {
      error: String(error),
    });

    return NextResponse.json(
      {
        success: false,
        error: "Failed to get session info",
        errorType: ErrorType.UNKNOWN,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
