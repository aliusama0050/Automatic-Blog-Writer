import { Page } from "puppeteer-core";
import { DOMSnapshot, DOMElement } from "../types";
import { logger } from "./logger";

export interface SnapshotOptions {
  includeHidden?: boolean;
  maxElements?: number;
  includeStyles?: boolean;
  includeScripts?: boolean;
}

class DOMSnapshotUtility {
  private defaultOptions: SnapshotOptions = {
    includeHidden: false,
    maxElements: 1000,
    includeStyles: false,
    includeScripts: false,
  };

  /**
   * Capture simplified page structure for AI analysis
   */
  async capturePageStructure(
    page: Page,
    options: SnapshotOptions = {}
  ): Promise<DOMSnapshot> {
    const opts = { ...this.defaultOptions, ...options };

    try {
      const pageInfo = await page.evaluate(() => ({
        url: window.location.href,
        title: document.title,
      }));

      const elements = await page.evaluate((opts) => {
        const elements: DOMElement[] = [];
        const walker = document.createTreeWalker(
          document.body,
          NodeFilter.SHOW_ELEMENT,
          {
            acceptNode: (node) => {
              const element = node as Element;

              // Skip if we've reached max elements
              if (elements.length >= (opts.maxElements || 1000)) {
                return NodeFilter.FILTER_REJECT;
              }

              // Skip scripts and styles unless requested
              if (!opts.includeScripts && element.tagName === "SCRIPT") {
                return NodeFilter.FILTER_REJECT;
              }
              if (!opts.includeStyles && element.tagName === "STYLE") {
                return NodeFilter.FILTER_REJECT;
              }

              // Skip hidden elements unless requested
              if (!opts.includeHidden) {
                const style = window.getComputedStyle(element);
                if (
                  style.display === "none" ||
                  style.visibility === "hidden" ||
                  (element as HTMLElement).offsetParent === null
                ) {
                  return NodeFilter.FILTER_REJECT;
                }
              }

              return NodeFilter.FILTER_ACCEPT;
            },
          }
        );

        let node;
        while ((node = walker.nextNode())) {
          const element = node as Element;

          // Get element properties
          const textContent = element.textContent?.trim() || "";
          const attributes: Record<string, string> = {};

          // Extract relevant attributes
          for (let i = 0; i < element.attributes.length; i++) {
            const attr = element.attributes[i];
            const name = attr.name.toLowerCase();

            // Include important attributes
            if (
              name === "id" ||
              name === "class" ||
              name === "type" ||
              name === "role" ||
              name === "aria-label" ||
              name === "aria-labelledby" ||
              name === "aria-describedby" ||
              name === "placeholder" ||
              name === "value" ||
              name === "name" ||
              name === "data-testid" ||
              name === "data-test" ||
              name === "data-cy" ||
              name === "title" ||
              name === "alt" ||
              name.startsWith("data-")
            ) {
              attributes[name] = attr.value;
            }
          }

          // Check if element is interactable
          const isInteractable = (() => {
            const tagName = element.tagName.toLowerCase();
            const interactiveTags = [
              "button",
              "input",
              "textarea",
              "select",
              "a",
            ];
            if (interactiveTags.includes(tagName)) return true;
            if (element.hasAttribute("onclick")) return true;
            if (element.hasAttribute("tabindex")) return true;
            if (element.getAttribute("role") === "button") return true;
            return false;
          })();

          // Get bounding box
          const rect = element.getBoundingClientRect();
          const boundingBox =
            rect.width > 0 && rect.height > 0
              ? {
                  x: Math.round(rect.left),
                  y: Math.round(rect.top),
                  width: Math.round(rect.width),
                  height: Math.round(rect.height),
                }
              : undefined;

          elements.push({
            tagName: element.tagName.toLowerCase(),
            textContent: textContent.substring(0, 200), // Limit text length
            attributes,
            boundingBox,
            isVisible: true, // Already filtered by walker
            isInteractable,
          });
        }

        return elements;
      }, opts);

      const snapshot: DOMSnapshot = {
        url: pageInfo.url,
        title: pageInfo.title,
        elements,
        timestamp: new Date().toISOString(),
      };

      await logger.debug("Captured DOM snapshot", {
        url: snapshot.url,
        elementCount: snapshot.elements.length,
        options: opts,
      });

      return snapshot;
    } catch (error) {
      await logger.error("Failed to capture DOM snapshot", {
        error: String(error),
        options: opts,
      });
      throw error;
    }
  }

  /**
   * Capture focused snapshot around a specific element
   */
  async captureFocusedSnapshot(
    page: Page,
    selector: string,
    contextRadius: number = 5
  ): Promise<DOMSnapshot> {
    try {
      const focusedSnapshot = await page.evaluate(
        (selector, contextRadius) => {
          const targetElement = document.querySelector(selector);
          if (!targetElement) {
            throw new Error(`Element not found: ${selector}`);
          }

          const elements: DOMElement[] = [];
          const processed = new Set<Element>();

          // Function to check if element is interactable
          const isElementInteractable = (element: Element): boolean => {
            const tagName = element.tagName.toLowerCase();
            const interactiveTags = [
              "button",
              "input",
              "textarea",
              "select",
              "a",
            ];

            if (interactiveTags.includes(tagName)) return true;
            if (element.hasAttribute("onclick")) return true;
            if (element.hasAttribute("tabindex")) return true;
            if (element.getAttribute("role") === "button") return true;

            return false;
          };

          // Function to process element
          const processElement = (element: Element) => {
            if (processed.has(element)) return;
            processed.add(element);

            const textContent = element.textContent?.trim() || "";
            const attributes: Record<string, string> = {};

            for (let i = 0; i < element.attributes.length; i++) {
              const attr = element.attributes[i];
              const name = attr.name.toLowerCase();

              if (
                name === "id" ||
                name === "class" ||
                name === "type" ||
                name === "role" ||
                name === "aria-label" ||
                name === "placeholder" ||
                name === "value" ||
                name === "name" ||
                name === "data-testid" ||
                name.startsWith("data-")
              ) {
                attributes[name] = attr.value;
              }
            }

            const rect = element.getBoundingClientRect();
            const boundingBox =
              rect.width > 0 && rect.height > 0
                ? {
                    x: Math.round(rect.left),
                    y: Math.round(rect.top),
                    width: Math.round(rect.width),
                    height: Math.round(rect.height),
                  }
                : undefined;

            elements.push({
              tagName: element.tagName.toLowerCase(),
              textContent: textContent.substring(0, 200),
              attributes,
              boundingBox,
              isVisible: true,
              isInteractable: isElementInteractable(element),
            });
          };

          // Process target element and its context
          const walker = document.createTreeWalker(
            document.body,
            NodeFilter.SHOW_ELEMENT,
            {
              acceptNode: (node) => {
                const element = node as Element;
                const rect = element.getBoundingClientRect();
                const targetRect = targetElement.getBoundingClientRect();

                // Include elements within context radius
                const distance = Math.sqrt(
                  Math.pow(rect.left - targetRect.left, 2) +
                    Math.pow(rect.top - targetRect.top, 2)
                );

                return distance <= contextRadius * 100
                  ? NodeFilter.FILTER_ACCEPT
                  : NodeFilter.FILTER_REJECT;
              },
            }
          );

          let node;
          while ((node = walker.nextNode())) {
            processElement(node as Element);
          }

          return elements;
        },
        selector,
        contextRadius
      );

      const pageInfo = await page.evaluate(() => ({
        url: window.location.href,
        title: document.title,
      }));

      return {
        url: pageInfo.url,
        title: pageInfo.title,
        elements: focusedSnapshot,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      await logger.error("Failed to capture focused snapshot", {
        selector,
        error: String(error),
      });
      throw error;
    }
  }

  /**
   * Check if element is interactable (helper function)
   */
  private isElementInteractable(element: Element): boolean {
    const tagName = element.tagName.toLowerCase();
    const interactiveTags = ["button", "input", "textarea", "select", "a"];

    if (interactiveTags.includes(tagName)) return true;
    if (element.hasAttribute("onclick")) return true;
    if (element.hasAttribute("tabindex")) return true;
    if (element.getAttribute("role") === "button") return true;

    return false;
  }

  /**
   * Extract text content from specific elements
   */
  async extractTextContent(
    page: Page,
    selectors: string[]
  ): Promise<Record<string, string>> {
    try {
      const textContent = await page.evaluate((selectors) => {
        const result: Record<string, string> = {};

        for (const selector of selectors) {
          try {
            const element = document.querySelector(selector);
            if (element) {
              result[selector] = element.textContent?.trim() || "";
            } else {
              result[selector] = "";
            }
          } catch (error) {
            result[selector] = "";
          }
        }

        return result;
      }, selectors);

      return textContent;
    } catch (error) {
      await logger.error("Failed to extract text content", {
        selectors,
        error: String(error),
      });
      return {};
    }
  }

  /**
   * Check if specific elements exist and are visible
   */
  async checkElementVisibility(
    page: Page,
    selectors: string[]
  ): Promise<Record<string, boolean>> {
    try {
      const visibility = await page.evaluate((selectors) => {
        const result: Record<string, boolean> = {};

        for (const selector of selectors) {
          try {
            const element = document.querySelector(selector);
            if (element) {
              const style = window.getComputedStyle(element);
              result[selector] =
                style.display !== "none" &&
                style.visibility !== "hidden" &&
                (element as HTMLElement).offsetParent !== null;
            } else {
              result[selector] = false;
            }
          } catch (error) {
            result[selector] = false;
          }
        }

        return result;
      }, selectors);

      return visibility;
    } catch (error) {
      await logger.error("Failed to check element visibility", {
        selectors,
        error: String(error),
      });
      return {};
    }
  }
}

export const domSnapshot = new DOMSnapshotUtility();
