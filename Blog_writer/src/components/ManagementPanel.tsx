"use client";

import { useState } from "react";
import { RefreshCw, Play, Square, Trash2, Settings } from "lucide-react";
import axios from "axios";

interface ManagementPanelProps {
  onRefresh: () => void;
}

export function ManagementPanel({ onRefresh }: ManagementPanelProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{
    text: string;
    type: "success" | "error";
  } | null>(null);

  const showMessage = (text: string, type: "success" | "error") => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 3000);
  };

  const handleAction = async (
    action: string,
    endpoint: string,
    method: "GET" | "POST" | "DELETE" = "POST"
  ) => {
    setIsLoading(true);
    try {
      const response = await axios({
        method,
        url: `/api/${endpoint}`,
      });

      if (response.data.success) {
        showMessage(response.data.data.message, "success");
        onRefresh(); // Refresh the dashboard
      } else {
        showMessage(response.data.error || "Action failed", "error");
      }
    } catch (error) {
      showMessage(`Failed to ${action.toLowerCase()}`, "error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20">
      <div className="flex items-center gap-3 mb-6">
        <Settings className="w-6 h-6 text-purple-400" />
        <h3 className="text-xl font-semibold text-white">System Management</h3>
      </div>

      <div className="space-y-4">
        {/* Session Management */}
        <div className="bg-black/20 rounded-xl p-4">
          <h4 className="text-lg font-medium text-white mb-3 flex items-center gap-2">
            <RefreshCw className="w-5 h-5" />
            Authentication & Session
          </h4>
          <p className="text-gray-300 text-sm mb-4">
            Authenticate with Google Opal and manage session storage.
          </p>
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => handleAction("Authenticate", "auth", "POST")}
              disabled={isLoading}
              className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 text-white rounded-lg transition-colors"
            >
              <Play className="w-4 h-4" />
              Authenticate with Google
            </button>
            <button
              onClick={() =>
                handleAction("Create Empty Session", "session", "POST")
              }
              disabled={isLoading}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white rounded-lg transition-colors"
            >
              <Play className="w-4 h-4" />
              Create Empty Session
            </button>
            <button
              onClick={() => handleAction("Clear Session", "session", "DELETE")}
              disabled={isLoading}
              className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-600 text-white rounded-lg transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              Clear Session
            </button>
            <button
              onClick={() =>
                handleAction("Test Session", "test-session", "GET")
              }
              disabled={isLoading}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white rounded-lg transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Test Session
            </button>
          </div>
          <div className="mt-3 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
            <p className="text-yellow-300 text-xs">
              <strong>Note:</strong> "Authenticate with Google" will open a
              browser window for you to sign in manually. This is required for
              first-time setup.
            </p>
          </div>
        </div>

        {/* Browser Pool Management */}
        <div className="bg-black/20 rounded-xl p-4">
          <h4 className="text-lg font-medium text-white mb-3 flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Browser Pool Management
          </h4>
          <p className="text-gray-300 text-sm mb-4">
            Manage browser contexts for improved performance.
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => handleAction("Initialize", "browser-pool", "POST")}
              disabled={isLoading}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white rounded-lg transition-colors"
            >
              <Play className="w-4 h-4" />
              Initialize Pool
            </button>
            <button
              onClick={() => handleAction("Close", "browser-pool", "DELETE")}
              disabled={isLoading}
              className="flex items-center gap-2 px-4 py-2 bg-orange-600 hover:bg-orange-700 disabled:bg-gray-600 text-white rounded-lg transition-colors"
            >
              <Square className="w-4 h-4" />
              Close Pool
            </button>
          </div>
        </div>

        {/* Status Message */}
        {message && (
          <div
            className={`p-3 rounded-lg ${
              message.type === "success"
                ? "bg-green-500/20 border border-green-500/30 text-green-300"
                : "bg-red-500/20 border border-red-500/30 text-red-300"
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-4">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
            <span className="ml-2 text-white">Processing...</span>
          </div>
        )}
      </div>
    </div>
  );
}
