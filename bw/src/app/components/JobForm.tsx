"use client";

import { useState } from "react";

interface JobFormProps {
  onSubmit: (prompt: string, showBrowser: boolean) => void;
  isLoading: boolean;
  canStartNewJob: boolean;
}

export default function JobForm({
  onSubmit,
  isLoading,
  canStartNewJob,
}: JobFormProps) {
  const [prompt, setPrompt] = useState("");
  const [showBrowser, setShowBrowser] = useState(false);
  // const [customChromePath, setCustomChromePath] = useState(''); // For future use

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (prompt.trim() && canStartNewJob) {
      onSubmit(prompt.trim(), showBrowser);
      setPrompt("");
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6 mb-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-4">
        Google Opal HTML Generator
      </h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="prompt"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Describe what you want to create
          </label>
          <textarea
            id="prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g., Create a landing page for a tech startup with modern design and call-to-action buttons..."
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 placeholder-gray-500"
            rows={4}
            disabled={isLoading || !canStartNewJob}
            required
            style={{
              color: "#111827", // Ensure dark text color
              opacity: 1, // Ensure full opacity
            }}
          />
        </div>

        <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
          <h3 className="text-sm font-medium text-yellow-800 mb-2">
            First Time Setup
          </h3>
          <p className="text-sm text-yellow-700 mb-2">
            On first run, you&apos;ll need to complete Google authentication in
            the browser window that opens.
          </p>
          <div className="text-xs text-yellow-600">
            <p>• Chrome browser will open automatically</p>
            <p>• Complete Google login when prompted</p>
            <p>• Your session will be saved for future use</p>
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
          <h3 className="text-sm font-medium text-blue-800 mb-2">
            Important Notes
          </h3>
          <div className="text-xs text-blue-700 space-y-1">
            <p>• Generation can take up to 30 minutes</p>
            <p>• Keep the browser window open during generation</p>
            <p>• Only one job can run at a time</p>
            <p>• HTML file will be downloaded automatically when ready</p>
          </div>
        </div>

        <div className="flex items-center justify-between bg-gray-50 border border-gray-200 rounded-md p-4">
          <div className="flex items-center">
            <span className="text-sm font-medium text-gray-700 mr-3">
              Show Browser
            </span>
            <button
              type="button"
              onClick={() => setShowBrowser(!showBrowser)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                showBrowser ? "bg-blue-600" : "bg-gray-200"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  showBrowser ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
          <span className="text-xs text-gray-500">
            {showBrowser
              ? "Browser will be visible"
              : "Browser will run in background"}
          </span>
        </div>

        <button
          type="submit"
          disabled={!prompt.trim() || isLoading || !canStartNewJob}
          className={`w-full py-2 px-4 rounded-md font-medium ${
            !prompt.trim() || isLoading || !canStartNewJob
              ? "bg-gray-300 text-gray-500 cursor-not-allowed"
              : "bg-blue-600 text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          }`}
        >
          {isLoading ? "Starting Job..." : "Generate HTML with Opal"}
        </button>

        {!canStartNewJob && (
          <p className="text-sm text-red-600 text-center">
            A job is already running. Please wait for it to complete.
          </p>
        )}
      </form>
    </div>
  );
}
