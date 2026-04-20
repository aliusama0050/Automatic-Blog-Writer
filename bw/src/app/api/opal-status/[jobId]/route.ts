import { NextRequest, NextResponse } from 'next/server';
import { JobManager } from '@/lib/job-manager';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  try {
    const { jobId } = await params;

    if (!jobId) {
      return NextResponse.json(
        { error: 'Job ID is required' },
        { status: 400 }
      );
    }

    // Get job progress
    const jobProgress = JobManager.getJobProgress(jobId);

    if (!jobProgress) {
      return NextResponse.json(
        { error: 'Job not found' },
        { status: 404 }
      );
    }

    // Return job status
    return NextResponse.json({
      jobId,
      ...jobProgress,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Error getting job status:', error);
    return NextResponse.json(
      { error: 'Failed to get job status' },
      { status: 500 }
    );
  }
}
