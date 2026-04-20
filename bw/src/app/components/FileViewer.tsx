"use client";

import { useState, useEffect } from "react";
import { FileInfo } from "@/types/job";

interface FileViewerProps {
  className?: string;
}

export default function FileViewer({ className = "" }: FileViewerProps) {
  const [files, setFiles] = useState<FileInfo[]>([]);
  const [selectedFile, setSelectedFile] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"html" | "json">("html");
  const [htmlContent, setHtmlContent] = useState<string>("");
  const [jsonContent, setJsonContent] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");
  const [saveMode, setSaveMode] = useState<"payload" | "both">("payload");
  const [isReExtracting, setIsReExtracting] = useState<boolean>(false);
  const [jsonSubTab, setJsonSubTab] = useState<"payload" | "debug">("payload");
  const [isRenaming, setIsRenaming] = useState<boolean>(false);
  const [newFileName, setNewFileName] = useState<string>("");

  // Fetch files list
  const fetchFiles = async () => {
    try {
      const response = await fetch("/api/files");
      if (response.ok) {
        const data = await response.json();
        setFiles(data.files);

        // Auto-select first file if none selected
        if (data.files.length > 0 && !selectedFile) {
          setSelectedFile(data.files[0].filename);
        }
      }
    } catch (error) {
      console.error("Error fetching files:", error);
    }
  };

  // Fetch HTML content
  const fetchHtmlContent = async (filename: string) => {
    if (!filename) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/files/${encodeURIComponent(filename)}/html`
      );
      if (response.ok) {
        const content = await response.text();
        setHtmlContent(content);
      } else {
        const errorData = await response.json();
        setError(`Failed to load HTML: ${errorData.error}`);
      }
    } catch (error) {
      setError("Error loading HTML content");
    } finally {
      setLoading(false);
    }
  };

  // Fetch JSON content
  const fetchJsonContent = async (filename: string) => {
    if (!filename) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/files/${encodeURIComponent(filename)}/json`
      );
      if (response.ok) {
        const content = await response.json();
        setJsonContent(content);
      } else {
        const errorData = await response.json();
        setError(`Failed to load JSON: ${errorData.error}`);
      }
    } catch (error) {
      setError("Error loading JSON content");
    } finally {
      setLoading(false);
    }
  };

  // Load content when file or tab changes
  useEffect(() => {
    if (selectedFile) {
      if (activeTab === "html") {
        fetchHtmlContent(selectedFile);
      } else if (activeTab === "json") {
        fetchJsonContent(selectedFile);
      }
    }
  }, [selectedFile, activeTab]);

  // Auto-refresh files list every 10 seconds
  useEffect(() => {
    fetchFiles();
    const interval = setInterval(fetchFiles, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleFileChange = (filename: string) => {
    setSelectedFile(filename);
    setError("");
  };

  const handleTabChange = (tab: "html" | "json") => {
    setActiveTab(tab);
  };

  const downloadFile = (filename: string, type: "html" | "json") => {
    const url =
      type === "html"
        ? `/api/files/${encodeURIComponent(filename)}/html`
        : `/api/files/${encodeURIComponent(filename)}/json`;

    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const reExtract = async (filename: string) => {
    if (!filename) return;

    setIsReExtracting(true);
    setError("");

    try {
      const response = await fetch("/api/extract", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ filename, saveMode }),
      });

      if (response.ok) {
        const data = await response.json();
        console.log("Re-extraction successful:", data.message);

        // Refresh the files list and current content
        await fetchFiles();
        if (activeTab === "json") {
          await fetchJsonContent(filename);
        }
      } else {
        const errorData = await response.json();
        setError(`Re-extraction failed: ${errorData.error}`);
      }
    } catch (error) {
      setError("Error during re-extraction");
      console.error("Re-extraction error:", error);
    } finally {
      setIsReExtracting(false);
    }
  };

  const handleRenameFile = async () => {
    if (!newFileName.trim()) return;

    setIsRenaming(true);
    setError("");

    try {
      const response = await fetch("/api/rename-file", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          newName: newFileName.trim(),
        }),
      });

      const data = await response.json();

      if (response.ok) {
        console.log("File renamed:", data);
        // Refresh files list
        await fetchFiles();
        setNewFileName("");
        alert(
          `File renamed successfully! Old: ${data.oldName}, New: ${data.newName}`
        );
      } else {
        setError(data.error || "Rename failed");
      }
    } catch (error) {
      console.error("Error renaming file:", error);
      setError("Error renaming file");
    } finally {
      setIsRenaming(false);
    }
  };

  // Helper functions for JSON content
  const isPayloadOnly = (content: any) => {
    return content && !content.payload && !content.debug;
  };

  const getPayloadData = (content: any) => {
    if (isPayloadOnly(content)) {
      return content;
    }
    return content?.payload || content;
  };

  const getDebugData = (content: any) => {
    return content?.debug || null;
  };

  const renderPayloadStats = (payload: any) => {
    if (!payload) return null;

    return (
      <div className="mb-4 p-3 bg-gray-50 rounded-lg">
        <h4 className="text-sm font-semibold text-gray-700 mb-2">
          Content Summary
        </h4>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div>
            <span className="text-gray-500">Words:</span>
            <span className="ml-1 font-medium text-gray-900">
              {payload.wordCount || 0}
            </span>
          </div>
          <div>
            <span className="text-gray-500">Reading Time:</span>
            <span className="ml-1 font-medium text-gray-900">
              {payload.readingTimeMinutes || 0}m
            </span>
          </div>
          <div>
            <span className="text-gray-500">Images:</span>
            <span className="ml-1 font-medium text-gray-900">
              {payload.images?.length || 0}
            </span>
          </div>
          <div>
            <span className="text-gray-500">Links:</span>
            <span className="ml-1 font-medium text-gray-900">
              {payload.links?.length || 0}
            </span>
          </div>
          <div>
            <span className="text-gray-500">Blocks:</span>
            <span className="ml-1 font-medium text-gray-900">
              {payload.blocks?.length || 0}
            </span>
          </div>
          <div>
            <span className="text-gray-500">Tags:</span>
            <span className="ml-1 font-medium text-gray-900">
              {payload.tags?.length || 0}
            </span>
          </div>
          <div>
            <span className="text-gray-500">Categories:</span>
            <span className="ml-1 font-medium text-gray-900">
              {payload.categories?.length || 0}
            </span>
          </div>
          <div>
            <span className="text-gray-500">Author:</span>
            <span className="ml-1 font-medium text-gray-900">
              {payload.author?.name || "N/A"}
            </span>
          </div>
        </div>
      </div>
    );
  };

  if (files.length === 0) {
    return (
      <div className={`bg-white rounded-lg shadow-md p-6 ${className}`}>
        <h3 className="text-lg font-semibold text-gray-800 mb-4">
          Generated Files
        </h3>
        <div className="text-center text-gray-500 py-8">
          <p>No HTML files found in output directory.</p>
          <p className="text-sm mt-2">
            Generate some content to see files here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`bg-white rounded-lg shadow-md p-6 w-full max-w-8xl ${className}`}
    >
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-800">Generated Files</h3>
        <div className="flex items-center space-x-4">
          <div className="text-sm text-gray-500">
            {files.length} file{files.length !== 1 ? "s" : ""} •{" "}
            {files.filter((f) => f.hasJson).length} with JSON
          </div>
          {/* Save Mode Toggle */}
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700">
              Save Mode
            </label>
            <select
              value={saveMode}
              onChange={(e) =>
                setSaveMode(e.target.value as "payload" | "both")
              }
              className="px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 bg-white"
            >
              <option value="payload" className="text-gray-900 bg-white">
                Publish Only
              </option>
              <option value="both" className="text-gray-900 bg-white">
                With Debug
              </option>
            </select>
          </div>

          {/* Rename File Controls */}
          <div className="flex items-center space-x-2">
            <input
              type="text"
              value={newFileName}
              onChange={(e) => setNewFileName(e.target.value)}
              placeholder="New filename.html"
              className="px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 bg-white w-40"
            />
            <button
              onClick={handleRenameFile}
              disabled={!newFileName.trim() || isRenaming}
              className={`px-3 py-1 text-sm rounded ${
                !newFileName.trim() || isRenaming
                  ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                  : "bg-orange-600 text-white hover:bg-orange-700"
              }`}
            >
              {isRenaming ? "Renaming..." : "Rename Latest"}
            </button>
          </div>
        </div>
      </div>

      {/* File Selector - Inline with label */}
      <div className="mb-6">
        <div className="flex items-center space-x-4">
          <label
            htmlFor="file-select"
            className="text-sm font-medium text-gray-700 whitespace-nowrap"
          >
            Select File
          </label>
          <select
            id="file-select"
            value={selectedFile}
            onChange={(e) => handleFileChange(e.target.value)}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 bg-white"
          >
            {files.map((file) => (
              <option key={file.filename} value={file.filename}>
                {file.filename} {file.hasJson ? "📄📋" : "📄"}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-4">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => handleTabChange("html")}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === "html"
                  ? "border-blue-500 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              HTML Preview
            </button>
            <button
              onClick={() => handleTabChange("json")}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === "json"
                  ? "border-blue-500 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
              disabled={
                !files.find((f) => f.filename === selectedFile)?.hasJson
              }
            >
              JSON Data
            </button>
          </nav>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mb-4 flex space-x-2">
        <button
          onClick={() => downloadFile(selectedFile, "html")}
          className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Download HTML
        </button>
        {files.find((f) => f.filename === selectedFile)?.hasJson && (
          <button
            onClick={() => downloadFile(selectedFile, "json")}
            className="px-3 py-1 text-sm bg-green-600 text-white rounded hover:bg-green-700"
          >
            Download JSON
          </button>
        )}
        <button
          onClick={() => reExtract(selectedFile)}
          disabled={isReExtracting || !selectedFile}
          className="px-3 py-1 text-sm bg-purple-600 text-white rounded hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
          title="Extract or re-extract JSON from HTML file"
        >
          {isReExtracting ? "Extracting..." : `Extract JSON (${saveMode})`}
        </button>
      </div>

      {/* Content Area */}
      <div className="border border-gray-200 rounded-lg overflow-hidden">
        {loading && (
          <div className="p-4 text-center text-gray-500">
            Loading {activeTab === "html" ? "HTML" : "JSON"} content...
          </div>
        )}

        {error && (
          <div className="p-4 text-center text-red-600 bg-red-50">{error}</div>
        )}

        {!loading && !error && activeTab === "html" && htmlContent && (
          <div className="h-[800px] overflow-auto">
            <iframe
              srcDoc={htmlContent}
              className="w-full h-full border-0"
              title="HTML Preview"
              sandbox="allow-scripts allow-same-origin"
            />
          </div>
        )}

        {!loading && !error && activeTab === "json" && jsonContent && (
          <div className="p-4">
            {/* JSON Sub-tabs for payload+debug format */}
            {!isPayloadOnly(jsonContent) && (
              <div className="mb-4">
                <div className="border-b border-gray-200">
                  <nav className="-mb-px flex space-x-8">
                    <button
                      onClick={() => setJsonSubTab("payload")}
                      className={`py-2 px-1 border-b-2 font-medium text-sm ${
                        jsonSubTab === "payload"
                          ? "border-blue-500 text-blue-600"
                          : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                      }`}
                    >
                      Publish Payload
                    </button>
                    <button
                      onClick={() => setJsonSubTab("debug")}
                      className={`py-2 px-1 border-b-2 font-medium text-sm ${
                        jsonSubTab === "debug"
                          ? "border-blue-500 text-blue-600"
                          : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                      }`}
                    >
                      Debug Info
                    </button>
                  </nav>
                </div>
              </div>
            )}

            {/* Content Summary for Payload */}
            {jsonSubTab === "payload" &&
              renderPayloadStats(getPayloadData(jsonContent))}

            {/* JSON Content */}
            <div className="max-h-[600px] overflow-auto">
              <pre className="text-sm text-gray-800 whitespace-pre-wrap">
                {jsonSubTab === "payload"
                  ? JSON.stringify(getPayloadData(jsonContent), null, 2)
                  : JSON.stringify(getDebugData(jsonContent), null, 2)}
              </pre>
            </div>
          </div>
        )}

        {!loading && !error && !htmlContent && !jsonContent && (
          <div className="p-4 text-center text-gray-500">
            No content to display
          </div>
        )}
      </div>
    </div>
  );
}
