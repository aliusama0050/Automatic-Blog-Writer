import { useState } from "react";
import { Job } from "@/hooks/useApi";
import { formatDate, getJobProgress } from "@/utils/formatters";
import {
  List,
  Plus,
  Eye,
  FileText,
  Download,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
} from "lucide-react";

interface JobsPanelProps {
  jobs: Job[];
}

export function JobsPanel({ jobs }: JobsPanelProps) {
  const [showJobModal, setShowJobModal] = useState(false);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <Clock className="h-4 w-4" />;
      case "running":
        return <AlertCircle className="h-4 w-4" />;
      case "completed":
        return <CheckCircle className="h-4 w-4" />;
      case "failed":
        return <XCircle className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const openReport = (url: string) => {
    window.open(url, "_blank");
  };

  const downloadReport = (url: string) => {
    const link = document.createElement("a");
    link.href = url;
    link.download = "";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="panel">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center">
          <List className="h-6 w-6 text-primary-500 mr-3" />
          <h2 className="text-xl font-bold text-gray-800">Recent Jobs</h2>
        </div>
        <button
          onClick={() => setShowJobModal(true)}
          className="btn-secondary flex items-center"
        >
          <Plus className="h-4 w-4 mr-2" />
          New Job
        </button>
      </div>

      {jobs.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <List className="h-12 w-12 mx-auto mb-4 text-gray-300" />
          <p>No jobs found. Submit a new job to get started!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {jobs.slice(0, 10).map((job) => (
            <div
              key={job.id}
              className={`glass-card rounded-lg p-4 border-l-4 ${
                job.status === "pending"
                  ? "border-yellow-400"
                  : job.status === "running"
                  ? "border-blue-400"
                  : job.status === "completed"
                  ? "border-green-400"
                  : "border-red-400"
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-3">
                  {getStatusIcon(job.status)}
                  <span className="font-mono text-sm text-gray-600 bg-gray-100 px-2 py-1 rounded">
                    {job.id}
                  </span>
                </div>
                <span className={`status-badge status-${job.status}`}>
                  {job.status}
                </span>
              </div>

              <div className="text-sm text-gray-600 space-y-1">
                <div>
                  <strong>Created:</strong> {formatDate(job.createdAt)}
                </div>
                {job.startedAt && (
                  <div>
                    <strong>Started:</strong> {formatDate(job.startedAt)}
                  </div>
                )}
                {job.completedAt && (
                  <div>
                    <strong>Completed:</strong> {formatDate(job.completedAt)}
                  </div>
                )}
              </div>

              {job.status === "running" && (
                <div className="mt-3">
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${getJobProgress(job)}%` }}
                    ></div>
                  </div>
                </div>
              )}

              {job.payload && (
                <div className="mt-3 p-3 bg-gray-50 rounded text-xs font-mono">
                  <strong>Payload:</strong>{" "}
                  {JSON.stringify(job.payload, null, 2)}
                </div>
              )}

              {job.error && (
                <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
                  <strong>Error:</strong> {job.error}
                </div>
              )}

              <div className="flex space-x-2 mt-4">
                <button
                  onClick={() => {
                    setSelectedJob(job);
                    setShowJobModal(true);
                  }}
                  className="btn-secondary flex items-center text-xs"
                >
                  <Eye className="h-3 w-3 mr-1" />
                  Details
                </button>
                {job.result?.viewUrl && (
                  <button
                    onClick={() => openReport(job.result!.viewUrl!)}
                    className="btn-secondary flex items-center text-xs"
                  >
                    <FileText className="h-3 w-3 mr-1" />
                    View Report
                  </button>
                )}
                {job.result?.downloadUrl && (
                  <button
                    onClick={() => downloadReport(job.result!.downloadUrl!)}
                    className="btn-secondary flex items-center text-xs"
                  >
                    <Download className="h-3 w-3 mr-1" />
                    Download
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Job Details Modal */}
      {showJobModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="glass-card rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">Job Details</h3>
              <button
                onClick={() => {
                  setShowJobModal(false);
                  setSelectedJob(null);
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                <XCircle className="h-6 w-6" />
              </button>
            </div>

            {selectedJob ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <strong>Job ID:</strong> {selectedJob.id}
                  </div>
                  <div>
                    <strong>Status:</strong>
                    <span
                      className={`status-badge status-${selectedJob.status} ml-2`}
                    >
                      {selectedJob.status}
                    </span>
                  </div>
                  <div>
                    <strong>Created:</strong>{" "}
                    {formatDate(selectedJob.createdAt)}
                  </div>
                  {selectedJob.startedAt && (
                    <div>
                      <strong>Started:</strong>{" "}
                      {formatDate(selectedJob.startedAt)}
                    </div>
                  )}
                  {selectedJob.completedAt && (
                    <div>
                      <strong>Completed:</strong>{" "}
                      {formatDate(selectedJob.completedAt)}
                    </div>
                  )}
                </div>

                {selectedJob.payload && (
                  <div>
                    <strong>Payload:</strong>
                    <pre className="mt-2 p-3 bg-gray-50 rounded text-xs overflow-x-auto">
                      {JSON.stringify(selectedJob.payload, null, 2)}
                    </pre>
                  </div>
                )}

                {selectedJob.result && (
                  <div>
                    <strong>Result:</strong>
                    <pre className="mt-2 p-3 bg-gray-50 rounded text-xs overflow-x-auto">
                      {JSON.stringify(selectedJob.result, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-500">No job selected</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
