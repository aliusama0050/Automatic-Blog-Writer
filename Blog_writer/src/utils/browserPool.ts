import puppeteer, { Browser, Page } from "puppeteer-core";
import { getConfig } from "../config/opalConfig";
import { logger } from "./logger";

export interface BrowserPoolOptions {
  maxContexts: number;
  contextTimeout: number;
  idleTimeout: number;
}

export interface PooledPage {
  page: Page;
  createdAt: number;
  lastUsed: number;
  isActive: boolean;
}

class BrowserPool {
  private browser: Browser | null = null;
  private pages: PooledPage[] = [];
  private config = getConfig();
  private options: BrowserPoolOptions;
  private isInitializing = false;
  private initializationPromise: Promise<void> | null = null;

  constructor(options: Partial<BrowserPoolOptions> = {}) {
    this.options = {
      maxContexts: options.maxContexts || 1, // Start with just 1 page
      contextTimeout: options.contextTimeout || 900000, // 15 minutes for long jobs
      idleTimeout: options.idleTimeout || 30000000, // 5 minutes - keep pages alive longer
    };
  }

  /**
   * Initialize browser pool
   */
  async initialize(): Promise<void> {
    if (this.browser) return;

    // If already initializing, wait for that to complete
    if (this.isInitializing && this.initializationPromise) {
      return this.initializationPromise;
    }

    this.isInitializing = true;
    this.initializationPromise = this._doInitialize();

    try {
      await this.initializationPromise;
    } finally {
      this.isInitializing = false;
      this.initializationPromise = null;
    }
  }

  private async _doInitialize(): Promise<void> {
    await logger.info("Initializing browser pool", this.options);

    // Connect to remote Chrome instance via debugging port
    this.browser = await puppeteer.connect({
      browserURL: `http://localhost:${this.config.browser.debuggingPort}`,
    });

    // Start cleanup interval
    setInterval(() => this.cleanup(), 120000); // Every 2 minutes instead of 30 seconds
  }

  /**
   * Get a page from the pool or create a new one
   */
  async getPage(): Promise<Page> {
    await this.initialize();

    // Check for available page in pool
    const availablePage = this.pages.find((p) => !p.isActive);
    if (availablePage) {
      availablePage.isActive = true;
      availablePage.lastUsed = Date.now();
      return availablePage.page;
    }

    // Create new page if under limit
    if (this.pages.length < this.options.maxContexts) {
      await logger.info("Creating new page", {
        currentPages: this.pages.length,
        maxPages: this.options.maxContexts,
      });

      const page = await this.browser!.newPage();
      const pooledPage: PooledPage = {
        page,
        createdAt: Date.now(),
        lastUsed: Date.now(),
        isActive: true,
      };
      this.pages.push(pooledPage);

      await logger.info("Page created successfully", {
        totalPages: this.pages.length,
        activePages: this.pages.filter((p) => p.isActive).length,
      });

      return page;
    }

    // Wait for available page
    return this.waitForAvailablePage();
  }

  /**
   * Return a page to the pool
   */
  async returnPage(page: Page): Promise<void> {
    const pooledPage = this.pages.find((p) => p.page === page);

    if (pooledPage) {
      pooledPage.isActive = false;
      pooledPage.lastUsed = Date.now();
      await logger.debug("Returned page to pool", {
        createdAt: pooledPage.createdAt,
        lastUsed: pooledPage.lastUsed,
      });
    }
  }

  /**
   * Wait for an available page
   */
  private async waitForAvailablePage(): Promise<Page> {
    return new Promise((resolve) => {
      const checkForAvailable = () => {
        const availablePage = this.pages.find((p) => !p.isActive);

        if (availablePage) {
          availablePage.isActive = true;
          availablePage.lastUsed = Date.now();
          resolve(availablePage.page);
        } else {
          setTimeout(checkForAvailable, 100);
        }
      };

      checkForAvailable();
    });
  }

  /**
   * Clean up old and idle pages
   */
  private async cleanup(): Promise<void> {
    const now = Date.now();
    const pagesToRemove: PooledPage[] = [];

    for (const pooledPage of this.pages) {
      const age = now - pooledPage.createdAt;
      const idleTime = now - pooledPage.lastUsed;

      // Remove pages that are too old or have been idle too long
      if (
        age > this.options.contextTimeout ||
        (!pooledPage.isActive && idleTime > this.options.idleTimeout)
      ) {
        pagesToRemove.push(pooledPage);
      }
    }

    for (const pooledPage of pagesToRemove) {
      try {
        await pooledPage.page.close();
        const index = this.pages.indexOf(pooledPage);
        this.pages.splice(index, 1);

        await logger.debug("Cleaned up pooled page", {
          age: now - pooledPage.createdAt,
          idleTime: now - pooledPage.lastUsed,
        });
      } catch (error) {
        await logger.warn("Failed to cleanup page", {
          error: String(error),
        });
      }
    }
  }

  /**
   * Close all pages and browser
   */
  async close(): Promise<void> {
    await logger.info("Closing browser pool", {
      totalPages: this.pages.length,
    });

    // Close all pages
    for (const pooledPage of this.pages) {
      try {
        await pooledPage.page.close();
      } catch (error) {
        await logger.warn("Failed to close page", { error: String(error) });
      }
    }

    this.pages = [];

    // Disconnect from browser
    if (this.browser) {
      await this.browser.disconnect();
      this.browser = null;
    }

    await logger.info("Browser pool closed");
  }

  /**
   * Get pool statistics
   */
  getStats() {
    const now = Date.now();
    return {
      totalPages: this.pages.length,
      activePages: this.pages.filter((p) => p.isActive).length,
      idlePages: this.pages.filter((p) => !p.isActive).length,
      maxPages: this.options.maxContexts,
      averageAge:
        this.pages.length > 0
          ? this.pages.reduce((sum, p) => sum + (now - p.createdAt), 0) /
            this.pages.length
          : 0,
      averageIdleTime:
        this.pages.length > 0
          ? this.pages.reduce((sum, p) => sum + (now - p.lastUsed), 0) /
            this.pages.length
          : 0,
    };
  }
}

// Global browser pool instance
export const browserPool = new BrowserPool();
