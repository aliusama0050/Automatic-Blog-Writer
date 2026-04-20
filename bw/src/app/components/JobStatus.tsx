"use client";

import { useState, useEffect } from "react";
import { JobProgress } from "@/types/job";

interface JobStatusProps {
  jobId: string | null;
  onJobComplete: () => void;
}

export default function JobStatus({ jobId, onJobComplete }: JobStatusProps) {
  const [jobProgress, setJobProgress] = useState<JobProgress | null>(null);
  const [isPolling, setIsPolling] = useState(false);

  // Poll for job status updates
  useEffect(() => {
    if (!jobId) {
      setJobProgress(null);
      setIsPolling(false);
      return;
    }

    setIsPolling(true);
    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch(`/api/opal-status/${jobId}`);
        if (response.ok) {
          const data = await response.json();
          setJobProgress(data);

          // Stop polling if job is complete or failed
          if (data.status === "completed" || data.status === "failed") {
            setIsPolling(false);
            clearInterval(pollInterval);
            onJobComplete();
          }
        } else {
          console.error("Failed to fetch job status");
        }
      } catch (error) {
        console.error("Error polling job status:", error);
      }
    }, 2000); // Poll every 2 seconds

    return () => {
      clearInterval(pollInterval);
      setIsPolling(false);
    };
  }, [jobId, onJobComplete]);

  if (!jobId || !jobProgress) {
    return null;
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "text-green-600";
      case "failed":
        return "text-red-600";
      case "generating":
        return "text-blue-600";
      case "downloading":
        return "text-purple-600";
      default:
        return "text-yellow-600";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return "✅";
      case "failed":
        return "❌";
      case "generating":
        return "⚙️";
      case "downloading":
        return "📥";
      case "authenticating":
        return "🔐";
      case "waiting_for_start":
        return "⏳";
      default:
        return "🔄";
    }
  };

  const formatTime = (seconds?: number) => {
    if (!seconds) return "Calculating...";
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}m ${remainingSeconds}s`;
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-800">Job Status</h3>
        <div className="flex items-center space-x-2">
          <span
            className={`text-sm font-medium ${getStatusColor(
              jobProgress.status
            )}`}
          >
            {getStatusIcon(jobProgress.status)}{" "}
            {jobProgress.status.replace("_", " ").toUpperCase()}
          </span>
          {isPolling && (
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
          )}
        </div>
      </div>

      {/* Current Step */}
      <div className="mb-4">
        <p className="text-sm text-gray-700">
          <span className="font-medium">Current Step:</span>{" "}
          {jobProgress.currentStep}
        </p>
      </div>

      {/* Estimated Time */}
      {jobProgress.estimatedTimeRemaining &&
        jobProgress.status !== "completed" &&
        jobProgress.status !== "failed" && (
          <div className="mb-4">
            <p className="text-sm text-gray-700">
              <span className="font-medium">Estimated Time Remaining:</span>{" "}
              {formatTime(jobProgress.estimatedTimeRemaining)}
            </p>
          </div>
        )}

      {/* Error Message */}
      {jobProgress.error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
          <p className="text-sm text-red-700">
            <span className="font-medium">Error:</span> {jobProgress.error}
          </p>
        </div>
      )}

      {/* Download Button */}
      {jobProgress.status === "completed" &&
        jobProgress.downloadUrl &&
        jobProgress.filename && (
          <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-md">
            <p className="text-sm text-green-700 mb-3">
              ✅ HTML file generated successfully!
            </p>
            <a
              href={jobProgress.downloadUrl}
              download={jobProgress.filename}
              className="inline-flex items-center px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              📥 Download {jobProgress.filename}
            </a>
          </div>
        )}

      {/* Status-specific messages */}
      {jobProgress.status === "authenticating" && (
        <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
          <p className="text-sm text-yellow-700">
            🔐 Please complete Google authentication in the browser window that
            opened.
          </p>
        </div>
      )}

      {jobProgress.status === "waiting_for_start" && (
        <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
          <p className="text-sm text-blue-700">
            ⏳ Waiting for the Start button to appear on the Opal page. This may
            take a few minutes.
          </p>
        </div>
      )}

      {jobProgress.status === "generating" && (
        <div className="mt-4 p-3 bg-purple-50 border border-purple-200 rounded-md">
          <p className="text-sm text-purple-700">
            ⚙️ Opal is generating your HTML content. This process can take up to
            30 minutes.
          </p>
        </div>
      )}

      {jobProgress.status === "downloading" && (
        <div className="mt-4 p-3 bg-indigo-50 border border-indigo-200 rounded-md">
          <p className="text-sm text-indigo-700">
            📥 Downloading the generated HTML file...
          </p>
        </div>
      )}
    </div>
  );
}
