"use client";

import { useState } from "react";
import JobForm from "./components/JobForm";
import JobStatus from "./components/JobStatus";
import DebugInfo from "./components/DebugInfo";
import FileViewer from "./components/FileViewer";

export default function Home() {
  const [currentJobId, setCurrentJobId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [canStartNewJob, setCanStartNewJob] = useState(true);
  const [showDebug, setShowDebug] = useState(false);

  const handleJobSubmit = async (prompt: string, showBrowser: boolean) => {
    try {
      setIsLoading(true);
      setCanStartNewJob(false);

      const response = await fetch("/api/opal-job", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prompt, showBrowser }),
      });

      const data = await response.json();

      if (response.ok) {
        setCurrentJobId(data.jobId);
        console.log("Job started:", data.jobId);
      } else {
        console.error("Failed to start job:", data.error);
        alert(`Failed to start job: ${data.error}`);
        setCanStartNewJob(true);
      }
    } catch (error) {
      console.error("Error starting job:", error);
      alert("Error starting job. Please try again.");
      setCanStartNewJob(true);
    } finally {
      setIsLoading(false);
    }
  };

  const handleJobComplete = () => {
    setCurrentJobId(null);
    setCanStartNewJob(true);
    setShowDebug(false);
  };

  const handleToggleDebug = () => {
    setShowDebug(!showDebug);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-8xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Google Opal HTML Generator
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Automatically generate HTML content using Google Opal. Describe what
            you want to create and get a complete HTML file.
          </p>
        </div>

        {/* Main Content */}
        <div className="space-y-6">
          <JobForm
            onSubmit={handleJobSubmit}
            isLoading={isLoading}
            canStartNewJob={canStartNewJob}
          />

          {currentJobId && (
            <JobStatus jobId={currentJobId} onJobComplete={handleJobComplete} />
          )}

          <FileViewer />

          <DebugInfo
            jobId={currentJobId}
            showDebug={showDebug}
            onToggleDebug={handleToggleDebug}
          />
        </div>

        {/* Footer */}
        <div className="mt-12 text-center">
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
              How it works
            </h3>
            <div className="grid md:grid-cols-3 gap-6 text-sm text-gray-600">
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mb-3">
                  <span className="text-2xl">🔐</span>
                </div>
                <h4 className="font-medium text-gray-800 mb-2">
                  1. Authenticate
                </h4>
                <p>
                  Complete Google login in the browser window (first time only)
                </p>
              </div>
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mb-3">
                  <span className="text-2xl">⚙️</span>
                </div>
                <h4 className="font-medium text-gray-800 mb-2">2. Generate</h4>
                <p>Opal creates your HTML content (up to 30 minutes)</p>
              </div>
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mb-3">
                  <span className="text-2xl">📥</span>
                </div>
                <h4 className="font-medium text-gray-800 mb-2">3. Download</h4>
                <p>Get your complete HTML file ready to use</p>
              </div>
            </div>
          </div>

          <div className="mt-8 text-sm text-gray-500">
            <p>
              Built with Next.js and Puppeteer •
              <a
                href="https://opal.withgoogle.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:text-blue-800 ml-1"
              >
                Powered by Google Opal
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
