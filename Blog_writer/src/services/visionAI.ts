import fetch from "node-fetch";
import { logger } from "../utils/logger";

export interface VisionAnalysis {
  found: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  description: string;
}

export interface VisionReasoning {
  confident: boolean;
  reasoning: string;
  adjusted_coords?: {
    x: number;
    y: number;
  };
}

export interface VisionResult {
  vision: VisionAnalysis;
  reasoning: VisionReasoning;
}

export interface VisionConfig {
  localModel: string;
  localUrl: string;
  cloudModel: string;
  cloudUrl: string;
  screenshotFormat: string;
  maxRetries: number;
}

class VisionAIService {
  private config: VisionConfig;

  constructor() {
    this.config = {
      localModel: process.env.VISION_LOCAL_MODEL || "qwen2.5vl:3b",
      localUrl: process.env.VISION_LOCAL_URL || "http://localhost:11434",
      cloudModel: process.env.VISION_CLOUD_MODEL || "gpt-oss:120b",
      cloudUrl: process.env.VISION_CLOUD_URL || "https://ollama.com",
      screenshotFormat: "png",
      maxRetries: 10,
    };
  }

  /**
   * Analyze screenshot using hybrid vision + reasoning approach
   */
  async analyzeScreenshot(
    screenshotBuffer: Buffer,
    instruction: string
  ): Promise<VisionResult> {
    try {
      const base64Image = screenshotBuffer.toString('base64');
      
      await logger.info("Starting vision analysis", {
        instruction,
        imageSize: screenshotBuffer.length,
        localModel: this.config.localModel,
      });

      // 1) Local vision pass (qwen2.5vl:3b or llava)
      const visionResponse = await fetch(`${this.config.localUrl}/api/chat`, {
        method: "POST",
        headers: {"content-type":"application/json"},
        body: JSON.stringify({
          model: this.config.localModel,
          messages: [{
            role: "user",
            content: `Find the element to ${instruction}. Return JSON: {found: true/false, x: number, y: number, width: number, height: number, description: string}`,
            images: [base64Image]
          }],
          stream: false
        })
      });

      if (!visionResponse.ok) {
        throw new Error(`Local vision API failed: ${visionResponse.status} ${visionResponse.statusText}`);
      }

      const visionData = await visionResponse.json();
      const visionJSON = JSON.parse(visionData.message.content);

      await logger.info("Local vision analysis completed", {
        found: visionJSON.found,
        description: visionJSON.description,
        coordinates: { x: visionJSON.x, y: visionJSON.y, width: visionJSON.width, height: visionJSON.height }
      });

      // 2) Cloud reasoning pass for validation
      const cloudReason = await fetch(`${this.config.cloudUrl}/api/chat`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "authorization": `Bearer ${process.env.OLLAMA_API_KEY}`
        },
        body: JSON.stringify({
          model: this.config.cloudModel,
          messages: [{
            role: "user",
            content: `Vision model identified: ${JSON.stringify(visionJSON)}. Is this correct for "${instruction}"? Return JSON: {confident: true/false, reasoning: string, adjusted_coords?: {x,y}}`
          }],
          stream: false
        })
      });

      if (!cloudReason.ok) {
        throw new Error(`Cloud reasoning API failed: ${cloudReason.status} ${cloudReason.statusText}`);
      }

      const cloudData = await cloudReason.json();
      const reasoningJSON = JSON.parse(cloudData.message.content);

      await logger.info("Cloud reasoning completed", {
        confident: reasoningJSON.confident,
        reasoning: reasoningJSON.reasoning,
        hasAdjustedCoords: !!reasoningJSON.adjusted_coords
      });

      return { 
        vision: visionJSON, 
        reasoning: reasoningJSON 
      };

    } catch (error) {
      await logger.error("Vision analysis failed", {
        instruction,
        error: String(error),
      });

      // Return fallback result
      return {
        vision: {
          found: false,
          x: 0,
          y: 0,
          width: 0,
          height: 0,
          description: "Vision analysis failed"
        },
        reasoning: {
          confident: false,
          reasoning: `Vision analysis failed: ${error instanceof Error ? error.message : String(error)}`
        }
      };
    }
  }

  /**
   * Analyze screenshot for input field specifically
   */
  async analyzeScreenshotForInput(
    screenshotBuffer: Buffer,
    instruction: string
  ): Promise<VisionResult> {
    const modifiedInstruction = `Find the text input field to ${instruction}. Look for text boxes, input fields, or areas where text can be typed. Return JSON: {found: true/false, x: number, y: number, width: number, height: number, description: string}`;
    
    return this.analyzeScreenshot(screenshotBuffer, modifiedInstruction);
  }

  /**
   * Analyze screenshot for button specifically
   */
  async analyzeScreenshotForButton(
    screenshotBuffer: Buffer,
    instruction: string
  ): Promise<VisionResult> {
    const modifiedInstruction = `Find the button to ${instruction}. Look for clickable buttons, links, or interactive elements. Return JSON: {found: true/false, x: number, y: number, width: number, height: number, description: string}`;
    
    return this.analyzeScreenshot(screenshotBuffer, modifiedInstruction);
  }

  /**
   * Get configuration
   */
  getConfig(): VisionConfig {
    return { ...this.config };
  }
}

export const visionAI = new VisionAIService();
