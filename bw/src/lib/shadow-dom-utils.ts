import { Page, ElementHandle } from "puppeteer";
import { PollingService } from "./polling-service";
import { DebugUtils, ShadowDOMDebugInfo } from "./debug-utils";

/**
 * Shadow DOM utilities for Google Opal
 *
 * CRITICAL: These selectors must be verified by manually inspecting the Opal site
 * Use Chrome DevTools to examine the actual Shadow DOM structure
 */
export class ShadowDOMUtils {
  // Updated selectors based on actual Opal site inspection
  private static readonly OPAL_SELECTORS = {
    // Host elements that contain shadow roots
    hosts: {
      mainApp: "bb-main",
      canvasController: "bb-canvas-controller",
      splitter: "bb-splitter",
    },
    // Shadow DOM paths for Opal elements
    shadowPaths: {
      startButton: [
        "bb-main",
        "#content > bb-app-controller",
        "#content > app-basic",
        "#run",
      ],
      inputField: [
        "bb-main",
        "#content > bb-app-controller",
        "#content > app-basic",
        "#content > bb-floating-input",
        "#text-input",
      ],
      submitButton: [
        "bb-main",
        "#content > bb-app-controller",
        "#content > app-basic",
        "#content > bb-floating-input",
        "#continue",
      ],
    },
    // Fallback selectors for individual shadow elements
    shadow: {
      startButton: "button#run",
      inputField: "input[type='text']",
      downloadButton: "button[data-testid='download']",
      progressIndicator: ".progress-bar",
      statusText: ".status-text",
    },
  };

  /**
   * Pierce through multiple levels of Shadow DOM
   */
  static async pierceMultipleShadowRoots(
    page: Page,
    hostSelector: string,
    shadowSelectors: string[]
  ): Promise<ElementHandle<Element> | null> {
    console.log(
      `🔍 Piercing Shadow DOM: ${hostSelector} -> ${shadowSelectors.join(
        " -> "
      )}`
    );

    try {
      const element = await page.evaluateHandle(
        (host, selectors) => {
          let currentElement = document.querySelector(host);

          if (!currentElement) {
            console.log(`❌ Host element not found: ${host}`);
            return null;
          }

          // Navigate through each shadow root level
          for (const selector of selectors) {
            if (!currentElement.shadowRoot) {
              console.log(`❌ No shadow root found at level: ${selector}`);
              return null;
            }

            currentElement = currentElement.shadowRoot.querySelector(selector);
            if (!currentElement) {
              console.log(`❌ Shadow element not found: ${selector}`);
              return null;
            }
          }

          return currentElement;
        },
        hostSelector,
        shadowSelectors
      );

      return element.asElement() as ElementHandle<Element> | null;
    } catch (error) {
      console.error("Error piercing Shadow DOM:", error);
      return null;
    }
  }

  /**
   * Wait for Shadow DOM element with polling and debugging
   */
  static async waitForShadowElement(
    page: Page,
    hostSelector: string,
    shadowSelector: string,
    maxWaitTime: number = 1800000
  ): Promise<ElementHandle<Element> | null> {
    console.log(
      `⏳ Waiting for Shadow DOM element: ${hostSelector} -> ${shadowSelector}`
    );

    // Debug the selector before polling
    const debugInfo = await DebugUtils.debugShadowElement(
      page,
      hostSelector,
      shadowSelector
    );

    if (debugInfo.found && debugInfo.visible) {
      console.log(`✅ Shadow element already found and visible!`);
      // Return the element directly
      return await page
        .evaluateHandle(
          (host, shadow) => {
            const hostEl = document.querySelector(host);
            if (!hostEl || !hostEl.shadowRoot) return null;
            return hostEl.shadowRoot.querySelector(shadow);
          },
          hostSelector,
          shadowSelector
        )
        .then((handle) => handle.asElement() as ElementHandle<Element> | null);
    }

    return await PollingService.pollForShadowElement(
      page,
      hostSelector,
      shadowSelector,
      {
        maxWaitTime,
        onProgress: async (attempt, maxAttempts) => {
          const progress = Math.round((attempt / maxAttempts) * 100);
          console.log(
            `🔄 Shadow DOM polling progress: ${progress}% (${attempt}/${maxAttempts})`
          );

          // Debug every 5th attempt
          if (attempt % 5 === 0) {
            const currentDebug = await DebugUtils.debugShadowElement(
              page,
              hostSelector,
              shadowSelector
            );
            console.log(`🔍 Debug attempt ${attempt}:`, {
              found: currentDebug.found,
              visible: currentDebug.visible,
              error: currentDebug.error,
            });
          }
        },
        onError: (error) => {
          console.error("Shadow DOM polling error:", error);
        },
      }
    );
  }

  /**
   * Click element in Shadow DOM
   */
  static async clickShadowElement(
    page: Page,
    hostSelector: string,
    shadowSelector: string
  ): Promise<boolean> {
    try {
      const element = await this.waitForShadowElement(
        page,
        hostSelector,
        shadowSelector
      );

      if (!element) {
        console.log(
          `❌ Shadow element not found for clicking: ${hostSelector} -> ${shadowSelector}`
        );
        return false;
      }

      await element.click();
      console.log(
        `✅ Clicked Shadow DOM element: ${hostSelector} -> ${shadowSelector}`
      );
      return true;
    } catch (error) {
      console.error("Error clicking Shadow DOM element:", error);
      return false;
    }
  }

  /**
   * Type text into Shadow DOM input
   */
  static async typeInShadowElement(
    page: Page,
    hostSelector: string,
    shadowSelector: string,
    text: string
  ): Promise<boolean> {
    try {
      const element = await this.waitForShadowElement(
        page,
        hostSelector,
        shadowSelector
      );

      if (!element) {
        console.log(
          `❌ Shadow input not found: ${hostSelector} -> ${shadowSelector}`
        );
        return false;
      }

      // Clear existing text and type new text
      await element.click({ clickCount: 3 }); // Select all
      await element.type(text);
      console.log(`✅ Typed into Shadow DOM input: "${text}"`);
      return true;
    } catch (error) {
      console.error("Error typing in Shadow DOM element:", error);
      return false;
    }
  }

  /**
   * Get text content from Shadow DOM element
   */
  static async getShadowElementText(
    page: Page,
    hostSelector: string,
    shadowSelector: string
  ): Promise<string | null> {
    try {
      const element = await this.waitForShadowElement(
        page,
        hostSelector,
        shadowSelector
      );

      if (!element) {
        return null;
      }

      const text = await page.evaluate((el) => el.textContent, element);
      console.log(`📝 Shadow DOM text: "${text}"`);
      return text;
    } catch (error) {
      console.error("Error getting Shadow DOM text:", error);
      return null;
    }
  }

  /**
   * Check if Shadow DOM element is visible
   */
  static async isShadowElementVisible(
    page: Page,
    hostSelector: string,
    shadowSelector: string
  ): Promise<boolean> {
    try {
      const element = await this.waitForShadowElement(
        page,
        hostSelector,
        shadowSelector
      );

      if (!element) {
        return false;
      }

      const isVisible = await page.evaluate((el) => {
        const style = window.getComputedStyle(el);
        return (
          style.display !== "none" &&
          style.visibility !== "hidden" &&
          style.opacity !== "0"
        );
      }, element);

      console.log(`👁️  Shadow element visible: ${isVisible}`);
      return isVisible;
    } catch (error) {
      console.error("Error checking Shadow DOM visibility:", error);
      return false;
    }
  }

  /**
   * Get all Shadow DOM elements matching selector
   */
  static async getAllShadowElements(
    page: Page,
    hostSelector: string,
    shadowSelector: string
  ): Promise<ElementHandle<Element>[]> {
    try {
      const elements = await page.evaluateHandle(
        (host, shadow) => {
          const hostEl = document.querySelector(host);
          if (!hostEl || !hostEl.shadowRoot) return [];

          return Array.from(hostEl.shadowRoot.querySelectorAll(shadow));
        },
        hostSelector,
        shadowSelector
      );

      // Convert JSHandle to ElementHandle array
      const elementArray = await elements.evaluate((el) => el);
      if (Array.isArray(elementArray) && elementArray.length > 0) {
        // For now, return empty array as we can't easily convert JSHandle to ElementHandle
        // This method needs to be reimplemented if actually needed
        return [];
      }
      return [];
    } catch (error) {
      console.error("Error getting all Shadow DOM elements:", error);
      return [];
    }
  }

  /**
   * Debug: Log Shadow DOM structure
   */
  static async debugShadowDOMStructure(
    page: Page,
    hostSelector: string
  ): Promise<void> {
    try {
      console.log(`🔍 Debugging Shadow DOM structure for: ${hostSelector}`);

      const structure = await page.evaluate((host) => {
        const hostEl = document.querySelector(host);
        if (!hostEl) return { error: "Host element not found" };

        if (!hostEl.shadowRoot) return { error: "No shadow root found" };

        const walker = document.createTreeWalker(
          hostEl.shadowRoot,
          NodeFilter.SHOW_ELEMENT,
          null
        );

        const elements: Array<{
          tagName: string;
          id: string;
          className: string;
          textContent: string;
          attributes: Array<{ name: string; value: string }>;
        }> = [];
        let node = walker.nextNode();

        while (node) {
          elements.push({
            tagName: node.nodeName,
            id: (node as Element).id,
            className: (node as Element).className,
            textContent: node.textContent?.substring(0, 100) || "",
            attributes: Array.from((node as Element).attributes).map(
              (attr) => ({
                name: attr.name,
                value: attr.value,
              })
            ),
          });
          node = walker.nextNode();
        }

        return { elements };
      }, hostSelector);

      console.log(
        "📊 Shadow DOM Structure:",
        JSON.stringify(structure, null, 2)
      );
    } catch (error) {
      console.error("Error debugging Shadow DOM structure:", error);
    }
  }

  /**
   * Get Opal-specific selectors (to be updated after manual inspection)
   */
  static getOpalSelectors() {
    return this.OPAL_SELECTORS;
  }

  /**
   * Update selectors after manual inspection
   * Call this method after verifying selectors in Chrome DevTools
   */
  static updateSelectors(newSelectors: typeof this.OPAL_SELECTORS) {
    Object.assign(this.OPAL_SELECTORS, newSelectors);
    console.log("✅ Opal selectors updated");
  }

  /**
   * Debug a specific shadow DOM path
   */
  static async debugShadowPath(
    page: Page,
    path: string[]
  ): Promise<ShadowDOMDebugInfo | null> {
    try {
      console.log(`🔍 Debugging path: ${path.join(" -> ")}`);

      const element = await page.evaluateHandle((path) => {
        let currentElement = document.querySelector(path[0]);

        for (let i = 1; i < path.length; i++) {
          if (!currentElement) return null;

          if (i === path.length - 1) {
            // Last element - look for it directly
            return currentElement.querySelector(path[i]);
          } else {
            // Intermediate element - look in shadow root
            if (!currentElement.shadowRoot) return null;
            currentElement = currentElement.shadowRoot.querySelector(path[i]);
          }
        }

        return currentElement;
      }, path);

      if (!element || !element.asElement()) {
        console.log(`❌ Shadow path not found: ${path.join(" -> ")}`);
        return {
          hostSelector: path[0],
          shadowSelectors: path.slice(1),
          found: false,
          visible: false,
          error: "Shadow path not found",
        };
      }

      const elementInfo = await page.evaluate((el) => {
        const style = window.getComputedStyle(el);
        return {
          tagName: el.tagName,
          id: el.id,
          className: el.className,
          textContent: el.textContent?.substring(0, 100) || "",
          attributes: Array.from(el.attributes).map((attr) => ({
            name: attr.name,
            value: attr.value,
          })),
          computedStyle: {
            display: style.display,
            visibility: style.visibility,
            opacity: style.opacity,
            position: style.position,
            zIndex: style.zIndex,
          },
        };
      }, element.asElement()!);

      const isVisible =
        elementInfo.computedStyle.display !== "none" &&
        elementInfo.computedStyle.visibility !== "hidden" &&
        elementInfo.computedStyle.opacity !== "0";

      console.log(
        `✅ Shadow path found: ${path.join(" -> ")} (visible: ${isVisible})`
      );

      return {
        hostSelector: path[0],
        shadowSelectors: path.slice(1),
        found: true,
        visible: isVisible,
        elementInfo: {
          tagName: elementInfo.tagName,
          id: elementInfo.id,
          className: elementInfo.className,
          textContent: elementInfo.textContent,
          attributes: elementInfo.attributes,
        },
      };
    } catch (error) {
      console.error(`❌ Error debugging shadow path:`, error);
      return {
        hostSelector: path[0],
        shadowSelectors: path.slice(1),
        found: false,
        visible: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Comprehensive debugging of all Opal selectors
   */
  static async debugAllOpalSelectors(page: Page): Promise<{
    hostElements: ShadowDOMDebugInfo[];
    shadowElements: ShadowDOMDebugInfo[];
    summary: {
      totalHosts: number;
      foundHosts: number;
      totalShadow: number;
      foundShadow: number;
      visibleShadow: number;
    };
  }> {
    console.log("🔍 Starting comprehensive Opal selector debugging...");

    // Debug all host elements
    const hostDebugPromises = Object.entries(this.OPAL_SELECTORS.hosts).map(
      ([key, selector]) => DebugUtils.debugShadowElement(page, selector, "*")
    );
    const hostElements = await Promise.all(hostDebugPromises);

    // Debug shadow elements using the correct paths
    const shadowDebugPromises = Object.entries(
      this.OPAL_SELECTORS.shadowPaths
    ).map(async ([key, path]) => {
      console.log(`🔍 Debugging Shadow DOM path: ${key}`);
      return await this.debugShadowPath(page, path);
    });
    const shadowResults = await Promise.all(shadowDebugPromises);
    const shadowElements = shadowResults.filter(
      (result) => result !== null
    ) as ShadowDOMDebugInfo[];

    // Calculate summary
    const summary = {
      totalHosts: hostElements.length,
      foundHosts: hostElements.filter((h) => h.found).length,
      totalShadow: shadowElements.length,
      foundShadow: shadowElements.filter((s) => s.found).length,
      visibleShadow: shadowElements.filter((s) => s.visible).length,
    };

    console.log("📊 Opal Selector Debug Summary:");
    console.log(
      `   Host Elements: ${summary.foundHosts}/${summary.totalHosts} found`
    );
    console.log(
      `   Shadow Elements: ${summary.foundShadow}/${summary.totalShadow} found, ${summary.visibleShadow} visible`
    );

    // Log detailed results
    hostElements.forEach((result, index) => {
      const key = Object.keys(this.OPAL_SELECTORS.hosts)[index];
      console.log(
        `   Host ${key}: ${result.found ? "✅" : "❌"} ${result.hostSelector}`
      );
    });

    shadowElements.forEach((result) => {
      console.log(
        `   Shadow ${result.shadowSelectors[0]}: ${
          result.found ? "✅" : "❌"
        } ${result.visible ? "👁️" : "🙈"} ${result.hostSelector} -> ${
          result.shadowSelectors[0]
        }`
      );
    });

    return {
      hostElements,
      shadowElements,
      summary,
    };
  }

  /**
   * Find alternative selectors when current ones fail
   */
  static async findAlternativeSelectors(
    page: Page,
    searchPatterns: string[] = ["button", "input", "download", "start", "run"]
  ): Promise<
    Array<{
      pattern: string;
      elements: Array<{
        selector: string;
        elementInfo: any;
      }>;
    }>
  > {
    console.log("🔍 Searching for alternative selectors...");

    const results = await Promise.all(
      searchPatterns.map(async (pattern) => {
        const elements = await DebugUtils.getVisibleElements(page, pattern);
        return {
          pattern,
          elements,
        };
      })
    );

    results.forEach((result) => {
      if (result.elements.length > 0) {
        console.log(
          `   Found ${result.elements.length} elements matching "${result.pattern}"`
        );
        result.elements.forEach((el) => {
          console.log(
            `     👁️  ${el.selector} - "${el.elementInfo.textContent}"`
          );
        });
      }
    });

    return results;
  }
}
