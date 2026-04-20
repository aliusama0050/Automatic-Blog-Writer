import { Page, ElementHandle } from "puppeteer";

export interface SelectorDebugInfo {
  selector: string;
  found: boolean;
  visible: boolean;
  elementCount: number;
  elementInfo?: {
    tagName: string;
    id: string;
    className: string;
    textContent: string;
    attributes: Array<{ name: string; value: string }>;
  };
  error?: string;
}

export interface ShadowDOMDebugInfo {
  hostSelector: string;
  shadowSelectors: string[];
  found: boolean;
  visible: boolean;
  elementInfo?: {
    tagName: string;
    id: string;
    className: string;
    textContent: string;
    attributes: Array<{ name: string; value: string }>;
  };
  error?: string;
}

export class DebugUtils {
  /**
   * Debug a single selector and return detailed information
   */
  static async debugSelector(
    page: Page,
    selector: string
  ): Promise<SelectorDebugInfo> {
    try {
      console.log(`🔍 Debugging selector: ${selector}`);

      // Handle text-based selectors that aren't valid CSS
      let elements: ElementHandle<Element>[];
      if (selector.includes(":contains(")) {
        // Extract the base selector and text content
        const match = selector.match(/^(.+):contains\("([^"]+)"\)$/);
        if (match) {
          const [, baseSelector, textContent] = match;
          // Find elements using XPath for text content
          const xpath = `//${baseSelector}[contains(text(), "${textContent}")]`;
          elements = await page.$x(xpath);
        } else {
          throw new Error(`Invalid :contains() selector: ${selector}`);
        }
      } else {
        elements = await page.$$(selector);
      }

      const elementCount = elements.length;

      if (elementCount === 0) {
        console.log(`❌ Selector not found: ${selector}`);
        return {
          selector,
          found: false,
          visible: false,
          elementCount: 0,
          error: "Element not found",
        };
      }

      // Get the first element for detailed info
      const firstElement = elements[0];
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
      }, firstElement);

      const isVisible =
        elementInfo.computedStyle.display !== "none" &&
        elementInfo.computedStyle.visibility !== "hidden" &&
        elementInfo.computedStyle.opacity !== "0";

      console.log(
        `✅ Selector found: ${selector} (${elementCount} elements, visible: ${isVisible})`
      );

      return {
        selector,
        found: true,
        visible: isVisible,
        elementCount,
        elementInfo: {
          tagName: elementInfo.tagName,
          id: elementInfo.id,
          className: elementInfo.className,
          textContent: elementInfo.textContent,
          attributes: elementInfo.attributes,
        },
      };
    } catch (error) {
      console.error(`❌ Error debugging selector ${selector}:`, error);
      return {
        selector,
        found: false,
        visible: false,
        elementCount: 0,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Debug multiple selectors and return comparison
   */
  static async debugMultipleSelectors(
    page: Page,
    selectors: string[]
  ): Promise<SelectorDebugInfo[]> {
    console.log(`🔍 Debugging ${selectors.length} selectors...`);

    const results = await Promise.all(
      selectors.map((selector) => this.debugSelector(page, selector))
    );

    // Log summary
    const found = results.filter((r) => r.found);
    const visible = results.filter((r) => r.visible);

    console.log(`📊 Selector Debug Summary:`);
    console.log(`   Total selectors: ${selectors.length}`);
    console.log(`   Found: ${found.length}`);
    console.log(`   Visible: ${visible.length}`);

    found.forEach((result) => {
      console.log(
        `   ✅ ${result.selector} (${result.elementCount} elements, visible: ${result.visible})`
      );
    });

    return results;
  }

  /**
   * Debug Shadow DOM element with detailed information
   */
  static async debugShadowElement(
    page: Page,
    hostSelector: string,
    shadowSelector: string
  ): Promise<ShadowDOMDebugInfo> {
    try {
      console.log(
        `🔍 Debugging Shadow DOM: ${hostSelector} -> ${shadowSelector}`
      );

      const element = await page.evaluateHandle(
        (host, shadow) => {
          const hostEl = document.querySelector(host);
          if (!hostEl) return null;

          if (!hostEl.shadowRoot) return null;

          return hostEl.shadowRoot.querySelector(shadow);
        },
        hostSelector,
        shadowSelector
      );

      if (!element || !element.asElement()) {
        console.log(
          `❌ Shadow element not found: ${hostSelector} -> ${shadowSelector}`
        );
        return {
          hostSelector,
          shadowSelectors: [shadowSelector],
          found: false,
          visible: false,
          error: "Shadow element not found",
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
        `✅ Shadow element found: ${hostSelector} -> ${shadowSelector} (visible: ${isVisible})`
      );

      return {
        hostSelector,
        shadowSelectors: [shadowSelector],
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
      console.error(`❌ Error debugging Shadow DOM element:`, error);
      return {
        hostSelector,
        shadowSelectors: [shadowSelector],
        found: false,
        visible: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Debug multiple Shadow DOM paths
   */
  static async debugMultipleShadowPaths(
    page: Page,
    paths: Array<{ host: string; shadow: string }>
  ): Promise<ShadowDOMDebugInfo[]> {
    console.log(`🔍 Debugging ${paths.length} Shadow DOM paths...`);

    const results = await Promise.all(
      paths.map((path) => this.debugShadowElement(page, path.host, path.shadow))
    );

    // Log summary
    const found = results.filter((r) => r.found);
    const visible = results.filter((r) => r.visible);

    console.log(`📊 Shadow DOM Debug Summary:`);
    console.log(`   Total paths: ${paths.length}`);
    console.log(`   Found: ${found.length}`);
    console.log(`   Visible: ${visible.length}`);

    found.forEach((result) => {
      console.log(
        `   ✅ ${result.hostSelector} -> ${result.shadowSelectors[0]} (visible: ${result.visible})`
      );
    });

    return results;
  }

  /**
   * Get all visible elements matching a pattern
   */
  static async getVisibleElements(
    page: Page,
    pattern: string
  ): Promise<
    Array<{
      selector: string;
      elementInfo: any;
    }>
  > {
    try {
      console.log(
        `🔍 Finding all visible elements matching pattern: ${pattern}`
      );

      const elements = await page.evaluate((pattern) => {
        const allElements = document.querySelectorAll("*");
        const visibleElements: Array<{
          selector: string;
          elementInfo: any;
        }> = [];

        allElements.forEach((el) => {
          const style = window.getComputedStyle(el);
          const isVisible =
            style.display !== "none" &&
            style.visibility !== "hidden" &&
            style.opacity !== "0";

          if (isVisible) {
            const tagName = el.tagName.toLowerCase();
            const id = el.id ? `#${el.id}` : "";
            const className = el.className
              ? `.${el.className.split(" ").join(".")}`
              : "";
            const selector = `${tagName}${id}${className}`;

            if (
              selector.includes(pattern) ||
              el.textContent?.toLowerCase().includes(pattern.toLowerCase()) ||
              el.id?.toLowerCase().includes(pattern.toLowerCase()) ||
              el.className?.toLowerCase().includes(pattern.toLowerCase())
            ) {
              visibleElements.push({
                selector,
                elementInfo: {
                  tagName: el.tagName,
                  id: el.id,
                  className: el.className,
                  textContent: el.textContent?.substring(0, 100) || "",
                  attributes: Array.from(el.attributes).map((attr) => ({
                    name: attr.name,
                    value: attr.value,
                  })),
                },
              });
            }
          }
        });

        return visibleElements;
      }, pattern);

      console.log(
        `📊 Found ${elements.length} visible elements matching "${pattern}"`
      );
      elements.forEach((el) => {
        console.log(`   👁️  ${el.selector} - "${el.elementInfo.textContent}"`);
      });

      return elements;
    } catch (error) {
      console.error(`❌ Error finding visible elements:`, error);
      return [];
    }
  }

  /**
   * Take a debug screenshot with selector highlights
   */
  static async takeDebugScreenshotWithHighlights(
    page: Page,
    context: string,
    selectors: string[] = []
  ): Promise<string> {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      const filename = `debug-${context}-${timestamp}.png`;
      const filepath = `./downloads/${filename}`;

      // Add highlights for found selectors
      if (selectors.length > 0) {
        await page.evaluate((selectors) => {
          selectors.forEach((selector: string, index: number) => {
            const elements = document.querySelectorAll(selector);
            elements.forEach((el) => {
              (el as HTMLElement).style.outline = `3px solid ${
                index % 2 === 0 ? "red" : "blue"
              }`;
              (el as HTMLElement).style.outlineOffset = "2px";
            });
          });
        }, selectors);
      }

      await page.screenshot({
        path: filepath as `${string}.png`,
        fullPage: true,
      });

      // Remove highlights
      if (selectors.length > 0) {
        await page.evaluate((selectors) => {
          selectors.forEach((selector: string) => {
            const elements = document.querySelectorAll(selector);
            elements.forEach((el) => {
              (el as HTMLElement).style.outline = "";
              (el as HTMLElement).style.outlineOffset = "";
            });
          });
        }, selectors);
      }

      console.log(`📸 Debug screenshot with highlights saved: ${filepath}`);
      return filepath;
    } catch (error) {
      console.error("Failed to take debug screenshot with highlights:", error);
      return "";
    }
  }
}
