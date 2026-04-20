import { Page, ElementHandle } from "puppeteer";
import { PollingConfig } from "@/types/job";
import { DebugUtils, SelectorDebugInfo } from "./debug-utils";

export interface PollingOptions {
  interval?: number;
  maxWaitTime?: number;
  retries?: number;
  onProgress?: (attempt: number, maxAttempts: number) => void;
  onError?: (error: Error) => void;
  onDebug?: (debugInfo: SelectorDebugInfo) => void;
  enableDebug?: boolean;
}

export class PollingService {
  private static readonly DEFAULT_CONFIG: PollingConfig = {
    interval: 60000, // 60 seconds
    maxWaitTime: 1800000, // 30 minutes
    retries: 3,
  };

  /**
   * Poll for an element to appear on the page with debugging
   */
  static async pollForElement(
    page: Page,
    selector: string,
    options: PollingOptions = {}
  ): Promise<ElementHandle<Element> | null> {
    const config = { ...this.DEFAULT_CONFIG, ...options };
    const startTime = Date.now();
    let attempt = 0;

    console.log(`🔍 Polling for element: ${selector}`);
    console.log(
      `⏱️  Max wait time: ${config.maxWaitTime / 1000}s, Interval: ${
        config.interval / 1000
      }s`
    );

    // Initial debug check
    if (config.enableDebug) {
      const initialDebug = await DebugUtils.debugSelector(page, selector);
      if (config.onDebug) {
        config.onDebug(initialDebug);
      }

      if (initialDebug.found && initialDebug.visible) {
        console.log(`✅ Element already found and visible!`);
        return await page.$(selector);
      }
    }

    while (Date.now() - startTime < config.maxWaitTime) {
      attempt++;
      const elapsed = Math.round((Date.now() - startTime) / 1000);
      const remaining = Math.round(
        (config.maxWaitTime - (Date.now() - startTime)) / 1000
      );

      console.log(
        `🔄 Attempt ${attempt} (${elapsed}s elapsed, ${remaining}s remaining)`
      );

      try {
        const element = await page.$(selector);
        if (element) {
          console.log(`✅ Element found after ${elapsed}s`);

          // Debug the found element
          if (config.enableDebug) {
            const debugInfo = await DebugUtils.debugSelector(page, selector);
            if (config.onDebug) {
              config.onDebug(debugInfo);
            }
          }

          return element;
        }
      } catch (error) {
        console.log(`⚠️  Error checking element: ${error}`);
        if (config.onError) {
          config.onError(error as Error);
        }
      }

      // Debug every 5th attempt if enabled
      if (config.enableDebug && attempt % 5 === 0) {
        const debugInfo = await DebugUtils.debugSelector(page, selector);
        if (config.onDebug) {
          config.onDebug(debugInfo);
        }
        console.log(`🔍 Debug attempt ${attempt}:`, {
          found: debugInfo.found,
          visible: debugInfo.visible,
          elementCount: debugInfo.elementCount,
          error: debugInfo.error,
        });
      }

      // Progress callback
      if (config.onProgress) {
        const maxAttempts = Math.ceil(config.maxWaitTime / config.interval);
        config.onProgress(attempt, maxAttempts);
      }

      // Wait before next attempt
      await this.sleep(config.interval);
    }

    console.log(
      `❌ Timeout: Element not found after ${config.maxWaitTime / 1000}s`
    );

    // Final debug check on timeout
    if (config.enableDebug) {
      const finalDebug = await DebugUtils.debugSelector(page, selector);
      if (config.onDebug) {
        config.onDebug(finalDebug);
      }
      console.log(`🔍 Final debug on timeout:`, {
        found: finalDebug.found,
        visible: finalDebug.visible,
        elementCount: finalDebug.elementCount,
        error: finalDebug.error,
      });
    }

    return null;
  }

  /**
   * Poll for an element in Shadow DOM
   */
  static async pollForShadowElement(
    page: Page,
    hostSelector: string,
    shadowSelector: string,
    options: PollingOptions = {}
  ): Promise<ElementHandle<Element> | null> {
    const config = { ...this.DEFAULT_CONFIG, ...options };
    const startTime = Date.now();
    let attempt = 0;

    console.log(
      `🔍 Polling for shadow element: ${hostSelector} -> ${shadowSelector}`
    );

    while (Date.now() - startTime < config.maxWaitTime) {
      attempt++;
      const elapsed = Math.round((Date.now() - startTime) / 1000);

      console.log(`🔄 Shadow DOM attempt ${attempt} (${elapsed}s elapsed)`);

      try {
        const element = await page.evaluateHandle(
          (host, shadow) => {
            const hostEl = document.querySelector(host);
            if (!hostEl || !hostEl.shadowRoot) return null;
            return hostEl.shadowRoot.querySelector(shadow);
          },
          hostSelector,
          shadowSelector
        );

        if (element && element.asElement()) {
          console.log(`✅ Shadow element found after ${elapsed}s`);
          return element.asElement() as ElementHandle<Element>;
        }
      } catch (error) {
        console.log(`⚠️  Error checking shadow element: ${error}`);
        if (config.onError) {
          config.onError(error as Error);
        }
      }

      // Progress callback
      if (config.onProgress) {
        const maxAttempts = Math.ceil(config.maxWaitTime / config.interval);
        config.onProgress(attempt, maxAttempts);
      }

      await this.sleep(config.interval);
    }

    console.log(
      `❌ Timeout: Shadow element not found after ${config.maxWaitTime / 1000}s`
    );
    return null;
  }

  /**
   * Poll for multiple possible selectors (first match wins) with debugging
   */
  static async pollForAnyElement(
    page: Page,
    selectors: string[],
    options: PollingOptions = {}
  ): Promise<{ element: ElementHandle<Element>; selector: string } | null> {
    const config = { ...this.DEFAULT_CONFIG, ...options };
    const startTime = Date.now();
    let attempt = 0;

    console.log(`🔍 Polling for any of ${selectors.length} selectors`);

    // Initial debug check for all selectors
    if (config.enableDebug) {
      console.log(`🔍 Initial debug check for all selectors...`);
      const debugResults = await DebugUtils.debugMultipleSelectors(
        page,
        selectors
      );
      debugResults.forEach((result) => {
        if (config.onDebug) {
          config.onDebug(result);
        }
        console.log(
          `   ${result.found ? "✅" : "❌"} ${result.selector} (visible: ${
            result.visible
          })`
        );
      });

      // Check if any are already found and visible
      const foundVisible = debugResults.find((r) => r.found && r.visible);
      if (foundVisible) {
        console.log(`✅ Found visible element: ${foundVisible.selector}`);
        const element = await page.$(foundVisible.selector);
        if (element) {
          return { element, selector: foundVisible.selector };
        }
      }
    }

    while (Date.now() - startTime < config.maxWaitTime) {
      attempt++;
      const elapsed = Math.round((Date.now() - startTime) / 1000);

      console.log(`🔄 Multi-selector attempt ${attempt} (${elapsed}s elapsed)`);

      for (const selector of selectors) {
        try {
          const element = await page.$(selector);
          if (element) {
            console.log(`✅ Found element with selector: ${selector}`);

            // Debug the found element
            if (config.enableDebug) {
              const debugInfo = await DebugUtils.debugSelector(page, selector);
              if (config.onDebug) {
                config.onDebug(debugInfo);
              }
            }

            return { element, selector };
          }
        } catch (error) {
          console.log(`⚠️  Error checking selector ${selector}: ${error}`);
        }
      }

      // Debug every 5th attempt if enabled
      if (config.enableDebug && attempt % 5 === 0) {
        console.log(`🔍 Debug attempt ${attempt} for all selectors...`);
        const debugResults = await DebugUtils.debugMultipleSelectors(
          page,
          selectors
        );
        debugResults.forEach((result) => {
          if (config.onDebug) {
            config.onDebug(result);
          }
          console.log(
            `   ${result.found ? "✅" : "❌"} ${result.selector} (visible: ${
              result.visible
            })`
          );
        });
      }

      // Progress callback
      if (config.onProgress) {
        const maxAttempts = Math.ceil(config.maxWaitTime / config.interval);
        config.onProgress(attempt, maxAttempts);
      }

      await this.sleep(config.interval);
    }

    console.log(
      `❌ Timeout: None of ${selectors.length} selectors found after ${
        config.maxWaitTime / 1000
      }s`
    );

    // Final debug check on timeout
    if (config.enableDebug) {
      console.log(`🔍 Final debug check on timeout...`);
      const debugResults = await DebugUtils.debugMultipleSelectors(
        page,
        selectors
      );
      debugResults.forEach((result) => {
        if (config.onDebug) {
          config.onDebug(result);
        }
        console.log(
          `   ${result.found ? "✅" : "❌"} ${result.selector} (visible: ${
            result.visible
          })`
        );
      });
    }

    return null;
  }

  /**
   * Wait for a specific condition to be true
   */
  static async waitForCondition(
    condition: () => Promise<boolean>,
    options: PollingOptions = {}
  ): Promise<boolean> {
    const config = { ...this.DEFAULT_CONFIG, ...options };
    const startTime = Date.now();
    let attempt = 0;

    console.log(`🔍 Waiting for condition to be true`);

    while (Date.now() - startTime < config.maxWaitTime) {
      attempt++;
      const elapsed = Math.round((Date.now() - startTime) / 1000);

      try {
        const result = await condition();
        if (result) {
          console.log(`✅ Condition met after ${elapsed}s`);
          return true;
        }
      } catch (error) {
        console.log(`⚠️  Error checking condition: ${error}`);
        if (config.onError) {
          config.onError(error as Error);
        }
      }

      // Progress callback
      if (config.onProgress) {
        const maxAttempts = Math.ceil(config.maxWaitTime / config.interval);
        config.onProgress(attempt, maxAttempts);
      }

      await this.sleep(config.interval);
    }

    console.log(
      `❌ Timeout: Condition not met after ${config.maxWaitTime / 1000}s`
    );
    return false;
  }

  /**
   * Take screenshot on timeout/error
   */
  static async captureErrorScreenshot(
    page: Page,
    context: string
  ): Promise<string> {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      const filename = `error-${context}-${timestamp}.png`;
      const filepath = `./downloads/${filename}`;

      await page.screenshot({
        path: filepath as `${string}.png`,
        fullPage: true,
      });

      console.log(`📸 Error screenshot saved: ${filepath}`);
      return filepath;
    } catch (error) {
      console.error("Failed to capture error screenshot:", error);
      return "";
    }
  }

  /**
   * Sleep utility
   */
  private static sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
