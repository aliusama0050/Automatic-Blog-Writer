"use client";

import { useState, useEffect } from "react";

export interface SelectorDebugInfo {
  selector: string;
  found: boolean;
  visible: boolean;
  elementCount: number;
  elementInfo?: {
    tagName: string;
    id: string;
    className: string;
    textContent: string;
    attributes: Array<{ name: string; value: string }>;
  };
  error?: string;
}

export interface ShadowDOMDebugInfo {
  hostSelector: string;
  shadowSelectors: string[];
  found: boolean;
  visible: boolean;
  elementInfo?: {
    tagName: string;
    id: string;
    className: string;
    textContent: string;
    attributes: Array<{ name: string; value: string }>;
  };
  error?: string;
}

interface DebugInfoProps {
  jobId: string | null;
  showDebug: boolean;
  onToggleDebug: () => void;
}

export default function DebugInfo({
  jobId,
  showDebug,
  onToggleDebug,
}: DebugInfoProps) {
  const [debugData, setDebugData] = useState<{
    selectors: SelectorDebugInfo[];
    shadowElements: ShadowDOMDebugInfo[];
    lastUpdate: string;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Poll for debug information when debug mode is enabled
  useEffect(() => {
    if (!showDebug || !jobId) {
      setDebugData(null);
      return;
    }

    setIsLoading(true);
    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch(`/api/debug-info/${jobId}`);
        if (response.ok) {
          const data = await response.json();
          setDebugData(data);
        }
      } catch (error) {
        console.error("Failed to fetch debug info:", error);
      }
    }, 3000); // Poll every 3 seconds

    return () => {
      clearInterval(pollInterval);
      setIsLoading(false);
    };
  }, [showDebug, jobId]);

  if (!showDebug) {
    return (
      <div className="bg-gray-50 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-800">
            Debug Information
          </h3>
          <button
            onClick={onToggleDebug}
            className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            🔍 Enable Debug Mode
          </button>
        </div>
        <p className="text-sm text-gray-600 mt-2">
          Enable debug mode to see detailed selector information and visibility
          status.
        </p>
      </div>
    );
  }

  const getStatusIcon = (found: boolean, visible: boolean) => {
    if (found && visible) return "✅";
    if (found && !visible) return "👁️";
    return "❌";
  };

  const getStatusColor = (found: boolean, visible: boolean) => {
    if (found && visible) return "text-green-600";
    if (found && !visible) return "text-yellow-600";
    return "text-red-600";
  };

  return (
    <div className="debug-info bg-gray-50 rounded-lg p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-800">
          Debug Information
        </h3>
        <div className="flex items-center space-x-2">
          {isLoading && (
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
          )}
          <button
            onClick={onToggleDebug}
            className="px-4 py-2 bg-gray-600 text-white text-sm font-medium rounded-md hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500"
          >
            🔍 Disable Debug
          </button>
        </div>
      </div>

      {debugData ? (
        <div className="space-y-4">
          {/* Summary */}
          <div className="bg-white rounded-md p-3 border">
            <h4 className="font-medium text-gray-800 mb-2">Summary</h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-600">Regular Selectors:</span>
                <span className="ml-2 font-medium">
                  {debugData.selectors.filter((s) => s.found).length}/
                  {debugData.selectors.length} found
                </span>
              </div>
              <div>
                <span className="text-gray-600">Shadow Elements:</span>
                <span className="ml-2 font-medium">
                  {debugData.shadowElements.filter((s) => s.found).length}/
                  {debugData.shadowElements.length} found
                </span>
              </div>
              <div>
                <span className="text-gray-600">Visible Elements:</span>
                <span className="ml-2 font-medium">
                  {debugData.selectors.filter((s) => s.visible).length +
                    debugData.shadowElements.filter((s) => s.visible)
                      .length}{" "}
                  total
                </span>
              </div>
              <div>
                <span className="text-gray-600">Last Update:</span>
                <span className="ml-2 font-medium text-xs">
                  {new Date(debugData.lastUpdate).toLocaleTimeString()}
                </span>
              </div>
            </div>
          </div>

          {/* Regular Selectors */}
          {debugData.selectors.length > 0 && (
            <div className="bg-white rounded-md p-3 border">
              <h4 className="font-medium text-gray-800 mb-3">
                Regular Selectors
              </h4>
              <div className="space-y-2">
                {debugData.selectors.map((selector, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-2 bg-gray-50 rounded"
                  >
                    <div className="flex items-center space-x-3">
                      <span
                        className={getStatusColor(
                          selector.found,
                          selector.visible
                        )}
                      >
                        {getStatusIcon(selector.found, selector.visible)}
                      </span>
                      <code className="text-sm font-mono bg-gray-200 px-2 py-1 rounded">
                        {selector.selector}
                      </code>
                      {selector.elementCount > 0 && (
                        <span className="text-xs text-gray-500">
                          ({selector.elementCount} elements)
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-gray-500">
                      {selector.found
                        ? selector.visible
                          ? "Visible"
                          : "Hidden"
                        : "Not Found"}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Shadow DOM Elements */}
          {debugData.shadowElements.length > 0 && (
            <div className="bg-white rounded-md p-3 border">
              <h4 className="font-medium text-gray-800 mb-3">
                Shadow DOM Elements
              </h4>
              <div className="space-y-2">
                {debugData.shadowElements.map((element, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-2 bg-gray-50 rounded"
                  >
                    <div className="flex items-center space-x-3">
                      <span
                        className={getStatusColor(
                          element.found,
                          element.visible
                        )}
                      >
                        {getStatusIcon(element.found, element.visible)}
                      </span>
                      <div className="text-sm">
                        <code className="font-mono bg-gray-200 px-2 py-1 rounded">
                          {element.hostSelector}
                        </code>
                        <span className="mx-2 text-gray-400">→</span>
                        <code className="font-mono bg-gray-200 px-2 py-1 rounded">
                          {element.shadowSelectors[0]}
                        </code>
                      </div>
                    </div>
                    <div className="text-xs text-gray-500">
                      {element.found
                        ? element.visible
                          ? "Visible"
                          : "Hidden"
                        : "Not Found"}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Element Details */}
          <div className="bg-white rounded-md p-3 border">
            <h4 className="font-medium text-gray-800 mb-3">Element Details</h4>
            <div className="space-y-3">
              {[...debugData.selectors, ...debugData.shadowElements]
                .filter((item) => item.found && item.elementInfo)
                .map((item, index) => (
                  <div key={index} className="p-3 bg-gray-50 rounded">
                    <div className="flex items-center space-x-2 mb-2">
                      <code className="text-sm font-mono bg-gray-200 px-2 py-1 rounded">
                        {"shadowSelectors" in item
                          ? `${item.hostSelector} → ${item.shadowSelectors[0]}`
                          : item.selector}
                      </code>
                      <span
                        className={getStatusColor(item.found, item.visible)}
                      >
                        {getStatusIcon(item.found, item.visible)}
                      </span>
                    </div>
                    {item.elementInfo && (
                      <div className="text-xs text-gray-600 space-y-1">
                        <div>
                          <strong>Tag:</strong> {item.elementInfo.tagName}
                        </div>
                        {item.elementInfo.id && (
                          <div>
                            <strong>ID:</strong> {item.elementInfo.id}
                          </div>
                        )}
                        {item.elementInfo.className && (
                          <div>
                            <strong>Class:</strong> {item.elementInfo.className}
                          </div>
                        )}
                        {item.elementInfo.textContent && (
                          <div>
                            <strong>Text:</strong> "
                            {item.elementInfo.textContent}"
                          </div>
                        )}
                        {item.elementInfo.attributes.length > 0 && (
                          <div>
                            <strong>Attributes:</strong>
                            <div className="ml-2 mt-1">
                              {item.elementInfo.attributes.map(
                                (attr, attrIndex) => (
                                  <div key={attrIndex} className="text-xs">
                                    {attr.name}: "{attr.value}"
                                  </div>
                                )
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading debug information...</p>
        </div>
      )}
    </div>
  );
}
