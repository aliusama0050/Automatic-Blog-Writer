import { NextRequest, NextResponse } from "next/server";
import { PuppeteerService } from "@/lib/puppeteer-service";
import { ShadowDOMUtils } from "@/lib/shadow-dom-utils";
import { DebugUtils } from "@/lib/debug-utils";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  try {
    const { jobId } = await params;

    if (!PuppeteerService.getStatus().hasPage) {
      return NextResponse.json(
        {
          error: "Browser not initialized",
        },
        { status: 400 }
      );
    }

    // Get the current page
    const page = PuppeteerService.getPage();
    if (!page) {
      return NextResponse.json(
        {
          error: "No active page",
        },
        { status: 400 }
      );
    }

    // Get comprehensive debug information
    const opalDebug = await ShadowDOMUtils.debugAllOpalSelectors(page);

    // Get alternative selectors
    const alternativeSelectors = await ShadowDOMUtils.findAlternativeSelectors(
      page
    );

    // Convert Shadow DOM debug info to regular format for the UI
    const shadowElements = opalDebug.shadowElements.map((item) => ({
      hostSelector: item.hostSelector,
      shadowSelectors: item.shadowSelectors,
      found: item.found,
      visible: item.visible,
      elementInfo: item.elementInfo,
      error: item.error,
    }));

    // Get regular selectors that are commonly used
    const commonSelectors = [
      "button",
      'input[type="text"]',
      "textarea",
      'button[data-testid*="download"]',
      'button[data-testid*="start"]',
      'button[data-testid*="run"]',
      'button[aria-label*="download" i]',
      'button[aria-label*="start" i]',
      'button[aria-label*="run" i]',
      "a[download]",
      '[role="button"]',
    ];

    const regularSelectors = await DebugUtils.debugMultipleSelectors(
      page,
      commonSelectors
    );

    return NextResponse.json({
      selectors: regularSelectors,
      shadowElements,
      alternativeSelectors: alternativeSelectors.map((result) => ({
        pattern: result.pattern,
        count: result.elements.length,
        elements: result.elements.slice(0, 5), // Limit to first 5 elements
      })),
      summary: {
        totalSelectors: regularSelectors.length,
        foundSelectors: regularSelectors.filter((s) => s.found).length,
        visibleSelectors: regularSelectors.filter((s) => s.visible).length,
        totalShadowElements: shadowElements.length,
        foundShadowElements: shadowElements.filter((s) => s.found).length,
        visibleShadowElements: shadowElements.filter((s) => s.visible).length,
        opalSummary: opalDebug.summary,
      },
      lastUpdate: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Error getting debug info:", error);
    return NextResponse.json(
      {
        error: "Failed to get debug information",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
