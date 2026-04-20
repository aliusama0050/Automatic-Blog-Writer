import { NextRequest, NextResponse } from "next/server";
import { jobQueue } from "@/lib/jobQueue";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const jobId = params.id;
  const job = jobQueue.get(jobId);

  if (!job) {
    return NextResponse.json(
      {
        success: false,
        error: "Job not found",
        errorType: "UNKNOWN",
        timestamp: new Date().toISOString(),
      },
      { status: 404 }
    );
  }

  return NextResponse.json({
    success: true,
    data: job,
    timestamp: new Date().toISOString(),
  });
}
