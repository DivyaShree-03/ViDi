import type { Metadata } from "next";
import { notFound } from "next/navigation";
import RaviWorkerScreen from "@/components/RaviWorkerScreen";
import ReplacementWorkerScreen from "@/components/ReplacementWorkerScreen";
import { getDb, getRaviWorkerState } from "@/lib/db";
import { getReplacementWorkerState, resolveWorkerId } from "@/lib/coverage";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ workerId: string }>;
}): Promise<Metadata> {
  const { workerId } = await params;
  const resolved = resolveWorkerId(workerId);
  if (resolved === "W01") {
    return { title: "Ravi · Worker Shift Screen" };
  }
  if (resolved === "W02") {
    return { title: "Meena · Replacement Shift Screen" };
  }
  if (resolved === "W03") {
    return { title: "Arjun · Replacement Shift Screen" };
  }
  return { title: "Worker · Shift Screen" };
}

export default async function WorkerPage({
  params,
}: {
  params: Promise<{ workerId: string }>;
}) {
  const { workerId } = await params;
  const resolved = resolveWorkerId(workerId);
  if (!resolved) {
    notFound();
  }

  const db = getDb();
  if (resolved === "W01") {
    const raviState = getRaviWorkerState(db);
    return <RaviWorkerScreen initialState={raviState} />;
  }

  const state = getReplacementWorkerState(db, resolved);
  if (!state) {
    notFound();
  }

  return <ReplacementWorkerScreen initialState={state} slug={workerId} />;
}
