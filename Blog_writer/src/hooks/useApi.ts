import { useState, useEffect, useCallback } from "react";
import axios from "axios";

const API_BASE_URL = "";

export interface Job {
  id: string;
  status: "pending" | "running" | "completed" | "failed";
  payload: {
    topic?: string;
    query?: string;
  };
  result?: {
    success: boolean;
    viewUrl?: string;
    downloadUrl?: string;
  };
  createdAt: number;
  startedAt?: number;
  completedAt?: number;
  error?: string;
}

export interface Stats {
  jobs: {
    total: number;
    active: number;
    pending: number;
    completed: number;
    failed: number;
  };
  uptime: number;
  browserPool?: {
    totalContexts: number;
    activeContexts: number;
    idleContexts: number;
    maxContexts: number;
  };
  memory?: {
    heapUsed: number;
    heapTotal: number;
    rss: number;
  };
}

export interface Health {
  status: "healthy" | "degraded" | "unhealthy";
  checks: {
    opal: boolean;
    browser: boolean;
    session: boolean;
    storage: boolean;
    browserPool: boolean;
  };
  lastCheck: number;
}

export const useApi = () => {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [stats, setStats] = useState<Stats>({
    jobs: { total: 0, active: 0, pending: 0, completed: 0, failed: 0 },
    uptime: 0,
  });
  const [health, setHealth] = useState<Health>({
    status: "unhealthy",
    checks: {
      opal: false,
      browser: false,
      session: false,
      storage: false,
      browserPool: false,
    },
    lastCheck: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchJobs = useCallback(async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/jobs`);
      const jobsData = response.data.data || [];
      setJobs(jobsData.sort((a: Job, b: Job) => b.createdAt - a.createdAt));
    } catch (err) {
      console.error("Error fetching jobs:", err);
      setError("Failed to fetch jobs");
    }
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/stats`);
      setStats(
        response.data.data || {
          jobs: { total: 0, active: 0, pending: 0, completed: 0, failed: 0 },
          uptime: 0,
        }
      );
    } catch (err) {
      console.error("Error fetching stats:", err);
      setError("Failed to fetch stats");
    }
  }, []); // Remove stats dependency to prevent infinite loop

  const fetchHealth = useCallback(async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/health`);
      setHealth(
        response.data.data || {
          status: "unhealthy",
          checks: {
            opal: false,
            browser: false,
            session: false,
            storage: false,
            browserPool: false,
          },
          lastCheck: 0,
        }
      );
    } catch (err) {
      console.error("Error fetching health:", err);
      setError("Failed to fetch health");
    }
  }, []); // Remove health dependency to prevent infinite loop

  const refreshData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      await Promise.all([fetchJobs(), fetchStats(), fetchHealth()]);
    } catch (err) {
      setError("Failed to refresh data");
    } finally {
      setIsLoading(false);
    }
  }, [fetchJobs, fetchStats, fetchHealth]);

  const submitJob = useCallback(
    async (jobData: { text?: string; topic?: string; query?: string }) => {
      if (!jobData.text && !jobData.topic && !jobData.query) {
        throw new Error("Please provide some text for your Opal query");
      }

      try {
        const response = await axios.post(`${API_BASE_URL}/api/run`, jobData);
        if (response.data.success) {
          // Refresh data to show new job
          setTimeout(refreshData, 1000);
          return response.data.data;
        } else {
          throw new Error(response.data.error || "Failed to submit job");
        }
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to submit job";
        throw new Error(errorMessage);
      }
    },
    [refreshData]
  );

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  return {
    jobs,
    stats,
    health,
    isLoading,
    error,
    refreshData,
    submitJob,
  };
};
