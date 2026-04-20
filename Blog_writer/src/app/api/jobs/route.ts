import { NextResponse } from "next/server";
import { jobQueue } from "@/lib/jobQueue";

export async function GET() {
  const jobs = Array.from(jobQueue.values());

  return NextResponse.json({
    success: true,
    data: jobs,
    timestamp: new Date().toISOString(),
  });
}
