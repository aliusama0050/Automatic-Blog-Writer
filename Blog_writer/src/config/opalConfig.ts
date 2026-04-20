export interface OpalConfig {
  /** Browser and automation settings */
  browser: {
    headless: boolean;
    timeout: number;
    slowMo: number;
    args: string[];
    executablePath: string;
    debuggingPort: number;
    userDataDir: string;
  };

  /** Retry configuration */
  retry: {
    maxAttempts: number;
    baseDelay: number;
    maxDelay: number;
    backoffMultiplier: number;
    retryableErrors: string[];
  };

  /** Timeout settings (in milliseconds) */
  timeouts: {
    navigation: number;
    elementWait: number;
    download: number;
    processing: number;
    total: number;
  };

  /** Resource blocking for performance */
  resources: {
    blockImages: boolean;
    blockFonts: boolean;
    blockAnalytics: boolean;
    blockStylesheets: boolean;
  };

  /** Logging configuration */
  logging: {
    level: "debug" | "info" | "warn" | "error";
    enableScreenshots: boolean;
    enableTraces: boolean;
    logDir: string;
  };

  /** Vision AI settings */
  vision: {
    localModel: string;
    localUrl: string;
    cloudModel: string;
    cloudUrl: string;
    screenshotFormat: string;
    maxRetries: number;
  };

  /** Health check settings */
  healthCheck: {
    interval: number;
    timeout: number;
    maxFailures: number;
  };

  /** Session management */
  session: {
    refreshThreshold: number;
    maxAge: number;
    autoRefresh: boolean;
  };
}

const defaultConfig: OpalConfig = {
  browser: {
    headless: false, // Temporarily disabled for debugging
    timeout: 30000,
    slowMo: 100, // Added slow motion for easier debugging
    executablePath:
      "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    debuggingPort: 9222,
    userDataDir:
      "C:\\Users\\%USERNAME%\\AppData\\Local\\Google\\Chrome\\User Data",
    args: [
      "--disable-blink-features=AutomationControlled",
      "--disable-dev-shm-usage",
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-web-security",
      "--disable-features=VizDisplayCompositor",
      "--remote-debugging-port=9222",
      "--user-data-dir=C:\\Users\\%USERNAME%\\AppData\\Local\\Google\\Chrome\\User Data",
      "--profile-directory=Default",
    ],
  },

  retry: {
    maxAttempts: 3,
    baseDelay: 1000,
    maxDelay: 10000,
    backoffMultiplier: 2,
    retryableErrors: [
      "TIMEOUT",
      "SELECTOR_NOT_FOUND",
      "NAVIGATION_FAILED",
      "DOWNLOAD_FAILED",
    ],
  },

  timeouts: {
    navigation: 120000, // 2 minutes
    elementWait: 60000, // 1 minute
    download: 180000, // 3 minutes
    processing: 600000, // 10 minutes for job processing
    total: 900000, // 15 minutes total timeout
  },

  resources: {
    blockImages: true,
    blockFonts: true,
    blockAnalytics: true,
    blockStylesheets: false,
  },

  logging: {
    level: (process.env.LOG_LEVEL as any) || "info",
    enableScreenshots: process.env.ENABLE_SCREENSHOTS !== "false",
    enableTraces: process.env.ENABLE_TRACES === "true",
    logDir: process.env.LOG_DIR || "./logs",
  },

  vision: {
    localModel: process.env.VISION_LOCAL_MODEL || "qwen2.5vl:3b",
    localUrl: process.env.VISION_LOCAL_URL || "http://localhost:11434",
    cloudModel: process.env.VISION_CLOUD_MODEL || "gpt-oss:120b",
    cloudUrl: process.env.VISION_CLOUD_URL || "https://ollama.com",
    screenshotFormat: "png",
    maxRetries: 10,
  },

  healthCheck: {
    interval: 300000, // 5 minutes
    timeout: 30000,
    maxFailures: 3,
  },

  session: {
    refreshThreshold: 3600000, // 1 hour
    maxAge: 86400000, // 24 hours
    autoRefresh: true,
  },
};

/**
 * Get configuration with environment overrides
 */
export function getConfig(): OpalConfig {
  return {
    ...defaultConfig,
    browser: {
      ...defaultConfig.browser,
      headless: false, // Temporarily disabled for debugging
      timeout:
        Number(process.env.BROWSER_TIMEOUT) || defaultConfig.browser.timeout,
      slowMo:
        Number(process.env.BROWSER_SLOW_MO) || defaultConfig.browser.slowMo,
      executablePath:
        process.env.CHROME_EXECUTABLE_PATH ||
        defaultConfig.browser.executablePath,
      debuggingPort:
        Number(process.env.CHROME_DEBUGGING_PORT) ||
        defaultConfig.browser.debuggingPort,
      userDataDir:
        process.env.CHROME_USER_DATA_DIR || defaultConfig.browser.userDataDir,
    },
    retry: {
      ...defaultConfig.retry,
      maxAttempts:
        Number(process.env.MAX_RETRIES) || defaultConfig.retry.maxAttempts,
      baseDelay:
        Number(process.env.RETRY_BASE_DELAY) || defaultConfig.retry.baseDelay,
      maxDelay:
        Number(process.env.RETRY_MAX_DELAY) || defaultConfig.retry.maxDelay,
    },
    timeouts: {
      ...defaultConfig.timeouts,
      navigation:
        Number(process.env.NAV_TIMEOUT) || defaultConfig.timeouts.navigation,
      elementWait:
        Number(process.env.ELEMENT_TIMEOUT) ||
        defaultConfig.timeouts.elementWait,
      download:
        Number(process.env.DOWNLOAD_TIMEOUT) || defaultConfig.timeouts.download,
      processing:
        Number(process.env.PROCESSING_TIMEOUT) ||
        defaultConfig.timeouts.processing,
      total: Number(process.env.TOTAL_TIMEOUT) || defaultConfig.timeouts.total,
    },
    logging: {
      ...defaultConfig.logging,
      level: (process.env.LOG_LEVEL as any) || defaultConfig.logging.level,
      enableScreenshots: process.env.ENABLE_SCREENSHOTS !== "false",
      enableTraces: process.env.ENABLE_TRACES === "true",
      logDir: process.env.LOG_DIR || defaultConfig.logging.logDir,
    },
  };
}

/**
 * Validate configuration values
 */
export function validateConfig(config: OpalConfig): string[] {
  const errors: string[] = [];

  if (config.retry.maxAttempts < 1) {
    errors.push("maxAttempts must be at least 1");
  }

  if (config.timeouts.navigation < 1000) {
    errors.push("navigation timeout must be at least 1000ms");
  }

  if (config.timeouts.total < config.timeouts.navigation) {
    errors.push("total timeout must be greater than navigation timeout");
  }

  return errors;
}
