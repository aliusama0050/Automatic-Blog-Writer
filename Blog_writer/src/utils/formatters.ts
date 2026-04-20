export function formatDate(timestamp: number): string {
  if (!timestamp) return 'N/A';
  return new Date(timestamp).toLocaleString();
}

export function formatUptime(seconds: number): string {
  if (!seconds) return '0s';
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  } else if (minutes > 0) {
    return `${minutes}m ${secs}s`;
  } else {
    return `${secs}s`;
  }
}

export function formatMemory(bytes: number): string {
  if (!bytes) return '0 B';
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
}

export function getJobProgress(job: { status: string; startedAt?: number }): number {
  if (job.status === 'completed') return 100;
  if (job.status === 'failed') return 100;
  if (job.status === 'pending') return 0;
  if (job.status === 'running' && job.startedAt) {
    const elapsed = Date.now() - job.startedAt;
    const estimatedDuration = 30000; // 30 seconds estimated
    return Math.min(90, (elapsed / estimatedDuration) * 100);
  }
  return 0;
}