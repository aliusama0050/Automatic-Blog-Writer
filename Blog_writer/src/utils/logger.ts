import fs from "node:fs/promises";
import path from "node:path";
import { getConfig } from "../config/opalConfig";

export type LogLevel = "debug" | "info" | "warn" | "error";

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  context?: Record<string, any>;
  duration?: number;
  screenshot?: string;
  trace?: string;
}

export interface ExecutionMetrics {
  startTime: number;
  endTime?: number;
  steps: Array<{
    name: string;
    startTime: number;
    endTime?: number;
    duration?: number;
    success: boolean;
    error?: string;
  }>;
  totalDuration?: number;
  screenshots: string[];
  traces: string[];
}

class Logger {
  private config = getConfig();
  private metrics: ExecutionMetrics | null = null;
  private logBuffer: LogEntry[] = [];

  constructor() {
    this.ensureLogDir();
  }

  private async ensureLogDir() {
    try {
      await fs.mkdir(this.config.logging.logDir, { recursive: true });
    } catch (error) {
      console.error("Failed to create log directory:", error);
    }
  }

  private shouldLog(level: LogLevel): boolean {
    const levels: LogLevel[] = ["debug", "info", "warn", "error"];
    const currentLevelIndex = levels.indexOf(this.config.logging.level);
    const messageLevelIndex = levels.indexOf(level);
    return messageLevelIndex >= currentLevelIndex;
  }

  private formatLogEntry(entry: LogEntry): string {
    const contextStr = entry.context ? ` ${JSON.stringify(entry.context)}` : "";
    const durationStr = entry.duration ? ` (${entry.duration}ms)` : "";
    return `[${entry.timestamp}] ${entry.level.toUpperCase()}: ${
      entry.message
    }${durationStr}${contextStr}`;
  }

  private async writeLog(entry: LogEntry) {
    if (!this.shouldLog(entry.level)) return;

    const formatted = this.formatLogEntry(entry);
    console.log(formatted);

    // Buffer logs for batch writing
    this.logBuffer.push(entry);

    // Write to file if buffer is full or it's an error
    if (this.logBuffer.length >= 10 || entry.level === "error") {
      await this.flushLogs();
    }
  }

  private async flushLogs() {
    if (this.logBuffer.length === 0) return;

    try {
      const logFile = path.join(
        this.config.logging.logDir,
        `opal-runner-${new Date().toISOString().split("T")[0]}.log`
      );

      const logContent =
        this.logBuffer.map((entry) => this.formatLogEntry(entry)).join("\n") +
        "\n";

      await fs.appendFile(logFile, logContent);
      this.logBuffer = [];
    } catch (error) {
      console.error("Failed to write logs:", error);
    }
  }

  async debug(message: string, context?: Record<string, any>) {
    await this.writeLog({
      timestamp: new Date().toISOString(),
      level: "debug",
      message,
      context,
    });
  }

  async info(
    message: string,
    context?: Record<string, any>,
    duration?: number
  ) {
    await this.writeLog({
      timestamp: new Date().toISOString(),
      level: "info",
      message,
      context,
      duration,
    });
  }

  async warn(message: string, context?: Record<string, any>) {
    await this.writeLog({
      timestamp: new Date().toISOString(),
      level: "warn",
      message,
      context,
    });
  }

  async error(
    message: string,
    context?: Record<string, any>,
    screenshot?: string
  ) {
    await this.writeLog({
      timestamp: new Date().toISOString(),
      level: "error",
      message,
      context,
      screenshot,
    });
  }

  startExecution(): ExecutionMetrics {
    this.metrics = {
      startTime: Date.now(),
      steps: [],
      screenshots: [],
      traces: [],
    };
    return this.metrics;
  }

  startStep(name: string) {
    if (!this.metrics) return;

    this.metrics.steps.push({
      name,
      startTime: Date.now(),
      success: false,
    });
  }

  endStep(success: boolean, error?: string) {
    if (!this.metrics || this.metrics.steps.length === 0) return;

    const currentStep = this.metrics.steps[this.metrics.steps.length - 1];
    currentStep.endTime = Date.now();
    currentStep.duration = currentStep.endTime - currentStep.startTime;
    currentStep.success = success;
    if (error) currentStep.error = error;
  }

  endExecution(): ExecutionMetrics | null {
    if (!this.metrics) return null;

    this.metrics.endTime = Date.now();
    this.metrics.totalDuration = this.metrics.endTime - this.metrics.startTime;

    const finalMetrics = { ...this.metrics };
    this.metrics = null;
    return finalMetrics;
  }

  addScreenshot(path: string) {
    if (this.metrics) {
      this.metrics.screenshots.push(path);
    }
  }

  addTrace(path: string) {
    if (this.metrics) {
      this.metrics.traces.push(path);
    }
  }

  async captureScreenshot(page: any, name: string): Promise<string | null> {
    if (!this.config.logging.enableScreenshots) return null;

    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      const filename = `${name}-${timestamp}.png`;
      const filepath = path.join(this.config.logging.logDir, filename);

      await page.screenshot({ path: filepath, fullPage: true });
      this.addScreenshot(filepath);
      return filepath;
    } catch (error) {
      await this.error("Failed to capture screenshot", {
        name,
        error: String(error),
      });
      return null;
    }
  }

  async captureTrace(context: any, name: string): Promise<string | null> {
    if (!this.config.logging.enableTraces) return null;

    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      const filename = `${name}-${timestamp}.zip`;
      const filepath = path.join(this.config.logging.logDir, filename);

      await context.tracing.stop({ path: filepath });
      this.addTrace(filepath);
      return filepath;
    } catch (error) {
      await this.error("Failed to capture trace", {
        name,
        error: String(error),
      });
      return null;
    }
  }

  async flush() {
    await this.flushLogs();
  }
}

export const logger = new Logger();
