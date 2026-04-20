export type RunPayload = {
  // New single text input (preferred)
  text?: string;

  // Legacy fields for backward compatibility
  topic?: string;
  query?: string;

  // Additional fields for future extensibility
  // add fields you will map to Opal UI
};

export interface ExecutionResult {
  success: boolean;
  id?: string;
  viewUrl?: string;
  downloadUrl?: string;
  error?: string;
  errorType?: string;
  duration?: number;
  metrics?: ExecutionMetrics;
  suggestions?: string[];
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

export interface JobStatus {
  id: string;
  status: "pending" | "running" | "completed" | "failed";
  payload: RunPayload;
  result?: ExecutionResult;
  createdAt: number;
  startedAt?: number;
  completedAt?: number;
  error?: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  errorType?: string;
  suggestions?: string[];
  duration?: number;
  timestamp: string;
}

export interface HealthStatus {
  status: "healthy" | "degraded" | "unhealthy";
  checks: {
    opal: boolean;
    browser: boolean;
    session: boolean;
    storage: boolean;
    browserPool?: boolean;
  };
  lastCheck: number;
  uptime: number;
  version: string;
}

// DOM and AI related types
export interface DOMSnapshot {
  url: string;
  title: string;
  elements: DOMElement[];
  timestamp: string;
}

export interface DOMElement {
  tagName: string;
  textContent: string;
  attributes: Record<string, string>;
  boundingBox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  isVisible: boolean;
  isInteractable: boolean;
}

export interface AIResponse {
  success: boolean;
  elementSelector?: string;
  elementDescription?: string;
  action?: string;
  confidence?: number;
  reasoning?: string;
  error?: string;
}
