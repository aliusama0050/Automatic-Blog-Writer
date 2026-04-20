import { ChromeConfig } from "@/types/job";
import { existsSync } from "fs";

/**
 * Auto-detects Chrome installation paths on Windows
 * Falls back to manual configuration if not found
 */
export class ChromeDetector {
  private static readonly WINDOWS_CHROME_PATHS = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Users\\%USERNAME%\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Users\\%USERNAME%\\AppData\\Local\\Google\\Chrome SxS\\Application\\chrome.exe",
  ];

  /**
   * Auto-detect Chrome executable path
   */
  static async detectChromePath(): Promise<string | null> {
    console.log("🔍 Detecting Chrome installation...");

    for (const path of this.WINDOWS_CHROME_PATHS) {
      const expandedPath = path.replace(
        "%USERNAME%",
        process.env.USERNAME || ""
      );
      console.log(`Checking: ${expandedPath}`);

      if (existsSync(expandedPath)) {
        console.log(`✅ Found Chrome at: ${expandedPath}`);
        return expandedPath;
      }
    }

    console.log("❌ Chrome not found in common locations");
    return null;
  }

  /**
   * Get default Chrome configuration
   */
  static async getDefaultConfig(): Promise<ChromeConfig> {
    const executablePath = await this.detectChromePath();

    if (!executablePath) {
      throw new Error(
        "Chrome not found. Please install Google Chrome or configure the path manually in settings."
      );
    }

    return {
      executablePath,
      userDataDir: "./chrome-profile",
      headless: false,
    };
  }

  /**
   * Validate Chrome executable path
   */
  static validateChromePath(path: string): boolean {
    if (!path) return false;

    const normalizedPath = path.trim();
    if (!normalizedPath.endsWith(".exe")) {
      return false;
    }

    return existsSync(normalizedPath);
  }

  /**
   * Get Chrome version info (for debugging)
   */
  static async getChromeVersion(
    executablePath: string
  ): Promise<string | null> {
    try {
      const { exec } = await import("child_process");
      const { promisify } = await import("util");
      const execAsync = promisify(exec);

      const { stdout } = await execAsync(`"${executablePath}" --version`);
      return stdout.trim();
    } catch (error) {
      console.error("Failed to get Chrome version:", error);
      return null;
    }
  }
}
