"use client";

import { useState, useEffect } from "react";
import { StatsGrid } from "@/components/StatsGrid";
import { JobsPanel } from "@/components/JobsPanel";
import { HealthPanel } from "@/components/HealthPanel";
import { JobForm } from "@/components/JobForm";
import { Header } from "@/components/Header";
import { RefreshButton } from "@/components/RefreshButton";
import { Toast } from "@/components/Toast";
import { useApi } from "@/hooks/useApi";
import { ManagementPanel } from "@/components/ManagementPanel";

export default function Dashboard() {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error" | "info";
  } | null>(null);

  const { jobs, stats, health, isLoading, error, refreshData, submitJob } =
    useApi();

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshData();
      showToast("Data refreshed successfully", "success");
    } catch (err) {
      showToast("Failed to refresh data", "error");
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleJobSubmit = async (jobData: {
    text?: string;
    topic?: string;
    query?: string;
  }) => {
    try {
      await submitJob(jobData);
      showToast("Job submitted successfully!", "success");
    } catch (err) {
      showToast("Failed to submit job", "error");
    }
  };

  const showToast = (message: string, type: "success" | "error" | "info") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // Auto-refresh disabled to prevent constant reloading
  // useEffect(() => {
  //   const interval = setInterval(refreshData, 5000);
  //   return () => clearInterval(interval);
  // }, [refreshData]);

  if (isLoading && !jobs.length) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-white text-xl">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <Header />

        <StatsGrid stats={stats} />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <JobsPanel jobs={jobs} />
          <HealthPanel health={health} />
        </div>

        <ManagementPanel onRefresh={handleRefresh} />

        <JobForm onSubmit={handleJobSubmit} />

        <RefreshButton isRefreshing={isRefreshing} onRefresh={handleRefresh} />

        {toast && (
          <Toast
            message={toast.message}
            type={toast.type}
            onClose={() => setToast(null)}
          />
        )}
      </div>
    </div>
  );
}
