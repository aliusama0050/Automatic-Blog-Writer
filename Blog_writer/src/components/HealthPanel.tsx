import { useState } from "react";
import { Health } from "@/hooks/useApi";
import { formatDate } from "@/utils/formatters";
import {
  Heart,
  BarChart3,
  CheckCircle,
  XCircle,
  Activity,
  Monitor,
  Shield,
  Database,
  Cpu,
} from "lucide-react";

interface HealthPanelProps {
  health: Health;
}

export function HealthPanel({ health }: HealthPanelProps) {
  const [activeTab, setActiveTab] = useState<"health" | "analytics">("health");

  const getHealthDotColor = (status: string) => {
    switch (status) {
      case "healthy":
        return "bg-green-500";
      case "degraded":
        return "bg-yellow-500";
      case "unhealthy":
        return "bg-red-500";
      default:
        return "bg-gray-500";
    }
  };

  const healthChecks = [
    { key: "opal", label: "Opal Service", icon: Activity },
    { key: "browser", label: "Browser", icon: Monitor },
    { key: "session", label: "Session", icon: Shield },
    { key: "storage", label: "Storage", icon: Database },
    { key: "browserPool", label: "Browser Pool", icon: Cpu },
  ];

  return (
    <div className="panel">
      <div className="flex space-x-4 mb-6">
        <button
          onClick={() => setActiveTab("health")}
          className={`flex items-center px-4 py-2 rounded-lg font-semibold transition-all ${
            activeTab === "health"
              ? "bg-primary-500 text-white"
              : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          <Heart className="h-4 w-4 mr-2" />
          Health
        </button>
        <button
          onClick={() => setActiveTab("analytics")}
          className={`flex items-center px-4 py-2 rounded-lg font-semibold transition-all ${
            activeTab === "analytics"
              ? "bg-primary-500 text-white"
              : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          <BarChart3 className="h-4 w-4 mr-2" />
          Analytics
        </button>
      </div>

      {activeTab === "health" && (
        <div className="space-y-6">
          <div className="flex items-center space-x-4">
            <div
              className={`w-4 h-4 rounded-full ${getHealthDotColor(
                health.status
              )} animate-pulse`}
            ></div>
            <div>
              <div className="text-lg font-bold text-gray-800 uppercase">
                {health.status}
              </div>
              <div className="text-sm text-gray-600">
                Last check: {formatDate(health.lastCheck)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {healthChecks.map((check) => {
              const Icon = check.icon;
              const isHealthy =
                health.checks[check.key as keyof typeof health.checks];

              return (
                <div
                  key={check.key}
                  className="flex items-center p-4 bg-gray-50 rounded-lg"
                >
                  <div
                    className={`mr-3 ${
                      isHealthy ? "text-green-500" : "text-red-500"
                    }`}
                  >
                    {isHealthy ? (
                      <CheckCircle className="h-5 w-5" />
                    ) : (
                      <XCircle className="h-5 w-5" />
                    )}
                  </div>
                  <div className="flex items-center">
                    <Icon className="h-4 w-4 mr-2 text-gray-600" />
                    <div>
                      <div className="font-semibold text-gray-800">
                        {check.label}
                      </div>
                      <div className="text-sm text-gray-600">
                        {isHealthy ? "Healthy" : "Unhealthy"}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === "analytics" && (
        <div className="space-y-6">
          <div className="text-center py-8 text-gray-500">
            <BarChart3 className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p>Analytics coming soon...</p>
            <p className="text-sm">
              Performance metrics and charts will be displayed here.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
