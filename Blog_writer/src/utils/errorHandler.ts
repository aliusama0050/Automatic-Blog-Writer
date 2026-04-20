import { logger } from "./logger";
import { getConfig } from "../config/opalConfig";

export enum ErrorType {
  AUTHENTICATION = "authentication",
  TIMEOUT = "timeout",
  SELECTOR = "selector",
  NETWORK = "network",
  DOWNLOAD = "download",
  PROCESSING = "processing",
  NAVIGATION = "navigation",
  AI_ANALYSIS = "ai_analysis",
  AI_VALIDATION = "ai_validation",
  AI_API = "ai_api",
  UNKNOWN = "unknown",
}

export interface OpalError {
  type: ErrorType;
  message: string;
  originalError: Error;
  context: Record<string, any>;
  retryable: boolean;
  timestamp: number;
  screenshot?: string;
  trace?: string;
}

export interface RetryStrategy {
  maxAttempts: number;
  baseDelay: number;
  maxDelay: number;
  backoffMultiplier: number;
  retryableErrors: ErrorType[];
}

class ErrorHandler {
  private config = getConfig();

  /**
   * Categorize error and determine if it's retryable
   */
  categorizeError(error: Error, context: Record<string, any> = {}): OpalError {
    const message = error.message.toLowerCase();
    let type: ErrorType;
    let retryable = false;

    if (message.includes("timeout") || message.includes("timed out")) {
      type = ErrorType.TIMEOUT;
      retryable = true;
    } else if (
      message.includes("selector") ||
      message.includes("element not found") ||
      message.includes("locator")
    ) {
      type = ErrorType.SELECTOR;
      retryable = false; // Usually indicates UI changes
    } else if (
      message.includes("network") ||
      message.includes("connection") ||
      message.includes("fetch")
    ) {
      type = ErrorType.NETWORK;
      retryable = true;
    } else if (message.includes("download") || message.includes("saveas")) {
      type = ErrorType.DOWNLOAD;
      retryable = true;
    } else if (
      message.includes("auth") ||
      message.includes("login") ||
      message.includes("session")
    ) {
      type = ErrorType.AUTHENTICATION;
      retryable = true;
    } else if (
      message.includes("processing") ||
      message.includes("generating")
    ) {
      type = ErrorType.PROCESSING;
      retryable = true;
    } else if (message.includes("navigation") || message.includes("goto")) {
      type = ErrorType.NAVIGATION;
      retryable = true;
    } else if (
      message.includes("ai analysis") ||
      message.includes("ai failed to identify") ||
      message.includes("element identification")
    ) {
      type = ErrorType.AI_ANALYSIS;
      retryable = true;
    } else if (
      message.includes("ai validation") ||
      message.includes("validation failed")
    ) {
      type = ErrorType.AI_VALIDATION;
      retryable = true;
    } else if (
      message.includes("ollama") ||
      message.includes("ai api") ||
      message.includes("ai request")
    ) {
      type = ErrorType.AI_API;
      retryable = true;
    } else {
      type = ErrorType.UNKNOWN;
      retryable = false;
    }

    return {
      type,
      message: error.message,
      originalError: error,
      context,
      retryable,
      timestamp: Date.now(),
    };
  }

  /**
   * Calculate delay for retry with exponential backoff
   */
  calculateRetryDelay(attempt: number): number {
    const delay =
      this.config.retry.baseDelay *
      Math.pow(this.config.retry.backoffMultiplier, attempt - 1);
    return Math.min(delay, this.config.retry.maxDelay);
  }

  /**
   * Determine if error should be retried
   */
  shouldRetry(error: OpalError, attempt: number): boolean {
    if (attempt >= this.config.retry.maxAttempts) {
      return false;
    }

    if (!error.retryable) {
      return false;
    }

    return this.config.retry.retryableErrors.includes(error.type);
  }

  /**
   * Execute operation with retry logic
   */
  async executeWithRetry<T>(
    operation: () => Promise<T>,
    operationName: string,
    context: Record<string, any> = {}
  ): Promise<T> {
    let lastError: OpalError | null = null;

    for (let attempt = 1; attempt <= this.config.retry.maxAttempts; attempt++) {
      try {
        await logger.debug(`Executing ${operationName}`, {
          attempt,
          ...context,
        });

        const result = await operation();

        if (attempt > 1) {
          await logger.info(`${operationName} succeeded on retry`, {
            attempt,
            ...context,
          });
        }

        return result;
      } catch (error) {
        const opalError = this.categorizeError(error as Error, {
          ...context,
          attempt,
        });
        lastError = opalError;

        await logger.error(`${operationName} failed`, {
          attempt,
          errorType: opalError.type,
          retryable: opalError.retryable,
          ...context,
        });

        if (!this.shouldRetry(opalError, attempt)) {
          break;
        }

        const delay = this.calculateRetryDelay(attempt);
        await logger.info(`Retrying ${operationName} in ${delay}ms`, {
          attempt,
          delay,
          ...context,
        });

        await this.sleep(delay);
      }
    }

    // All retries exhausted
    await logger.error(`${operationName} failed after all retries`, {
      attempts: this.config.retry.maxAttempts,
      lastError: lastError?.message,
      errorType: lastError?.type,
      ...context,
    });

    throw lastError || new Error(`${operationName} failed`);
  }

  /**
   * Handle authentication errors with session refresh
   */
  async handleAuthError(error: OpalError, context: any): Promise<boolean> {
    await logger.warn("Authentication error detected", {
      error: error.message,
      context,
    });

    // Check if session refresh is enabled
    if (!this.config.session.autoRefresh) {
      return false;
    }

    try {
      // Attempt to refresh session
      await this.refreshSession(context);
      await logger.info("Session refreshed successfully");
      return true;
    } catch (refreshError) {
      await logger.error("Session refresh failed", {
        error: String(refreshError),
        context,
      });
      return false;
    }
  }

  /**
   * Refresh browser session
   */
  private async refreshSession(context: any): Promise<void> {
    // This would be implemented based on your session management strategy
    // For now, we'll just log the attempt
    await logger.info("Attempting session refresh", context);

    // In a real implementation, you might:
    // 1. Clear storage state
    // 2. Navigate to login page
    // 3. Wait for manual login
    // 4. Save new storage state

    throw new Error("Session refresh not implemented");
  }

  /**
   * Handle selector errors with fallback strategies
   */
  async handleSelectorError(error: OpalError, context: any): Promise<boolean> {
    await logger.warn("Selector error detected", {
      error: error.message,
      context,
    });

    // Check if we have fallback selectors
    if (context.fallbackSelectors && context.fallbackSelectors.length > 0) {
      await logger.info("Attempting fallback selectors", {
        fallbackCount: context.fallbackSelectors.length,
        context,
      });
      return true;
    }

    return false;
  }

  /**
   * Create comprehensive error report
   */
  createErrorReport(
    error: OpalError,
    executionContext: Record<string, any> = {}
  ): Record<string, any> {
    return {
      timestamp: new Date(error.timestamp).toISOString(),
      type: error.type,
      message: error.message,
      retryable: error.retryable,
      context: {
        ...error.context,
        ...executionContext,
      },
      stack: error.originalError.stack,
      screenshot: error.screenshot,
      trace: error.trace,
      suggestions: this.getErrorSuggestions(error),
    };
  }

  /**
   * Get suggestions for resolving specific error types
   */
  getErrorSuggestions(error: OpalError): string[] {
    const suggestions: string[] = [];

    switch (error.type) {
      case ErrorType.AUTHENTICATION:
        suggestions.push("Check if Google session has expired");
        suggestions.push("Re-run login command to refresh authentication");
        suggestions.push("Verify OPAL_URL is correct and accessible");
        break;

      case ErrorType.SELECTOR:
        suggestions.push("Opal UI may have changed - update selectors");
        suggestions.push("Check if page loaded completely");
        suggestions.push("Verify element is visible and interactable");
        break;

      case ErrorType.TIMEOUT:
        suggestions.push("Increase timeout values in configuration");
        suggestions.push("Check network connectivity");
        suggestions.push("Verify Opal service is responsive");
        break;

      case ErrorType.NETWORK:
        suggestions.push("Check internet connection");
        suggestions.push("Verify Opal service availability");
        suggestions.push("Try again in a few minutes");
        break;

      case ErrorType.DOWNLOAD:
        suggestions.push("Check download directory permissions");
        suggestions.push("Verify sufficient disk space");
        suggestions.push("Ensure download completed successfully");
        break;

      case ErrorType.PROCESSING:
        suggestions.push("Opal may be experiencing high load");
        suggestions.push("Increase processing timeout");
        suggestions.push("Try again later");
        break;

      case ErrorType.AI_ANALYSIS:
        suggestions.push("AI may need clearer instructions");
        suggestions.push("Check if page structure has changed");
        suggestions.push("Verify AI model is responding correctly");
        suggestions.push("Try rephrasing the instruction");
        break;

      case ErrorType.AI_VALIDATION:
        suggestions.push("AI validation may be too strict");
        suggestions.push("Check if action actually succeeded");
        suggestions.push("Verify expected outcome is realistic");
        break;

      case ErrorType.AI_API:
        suggestions.push("Check Ollama API key and configuration");
        suggestions.push("Verify AI service is accessible");
        suggestions.push("Check API rate limits and quotas");
        suggestions.push("Try again after a brief delay");
        break;

      default:
        suggestions.push("Check logs for more details");
        suggestions.push("Verify all configuration values");
        suggestions.push("Consider updating to latest version");
    }

    return suggestions;
  }

  /**
   * Sleep utility for retry delays
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

export const errorHandler = new ErrorHandler();
