export type JobStatus =
  | "idle"
  | "authenticating"
  | "waiting_for_start"
  | "generating"
  | "downloading"
  | "completed"
  | "failed";

export interface Job {
  id: string;
  status: JobStatus;
  prompt: string;
  createdAt: Date;
  updatedAt: Date;
  currentStep: string;
  error?: string;
  downloadUrl?: string;
  filename?: string;
  estimatedTimeRemaining?: number;
}

export interface JobProgress {
  status: JobStatus;
  currentStep: string;
  error?: string;
  downloadUrl?: string;
  filename?: string;
  estimatedTimeRemaining?: number;
}

export interface ChromeConfig {
  executablePath: string;
  userDataDir: string;
  headless: boolean;
}

export interface PollingConfig {
  interval: number;
  maxWaitTime: number;
  retries: number;
}

export interface FileInfo {
  filename: string;
  htmlPath: string;
  jsonPath?: string;
  createdAt: Date;
  size: number;
  hasJson: boolean;
}

export interface ExtractedContent {
  title: string;
  description: string;
  headings: Array<{
    level: number;
    text: string;
    id?: string;
  }>;
  paragraphs: string[];
  images: Array<{
    src: string;
    alt: string;
    title?: string;
  }>;
  links: Array<{
    href: string;
    text: string;
    title?: string;
  }>;
  metadata: Record<string, string>;
  structuredData: Array<{
    type: string;
    content: any;
  }>;
  extractedAt: string;
}
