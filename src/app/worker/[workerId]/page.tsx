import { notFound, redirect } from "next/navigation";
import ReplacementWorkerScreen from "@/components/ReplacementWorkerScreen";
import { getDb } from "@/lib/db";
import { getReplacementWorkerState, resolveWorkerId } from "@/lib/coverage";

export const dynamic = "force-dynamic";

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
  if (resolved === "W01") {
    redirect("/");
  }

  const db = getDb();
  const state = getReplacementWorkerState(db, resolved);
  if (!state) {
    notFound();
  }

  return <ReplacementWorkerScreen initialState={state} slug={workerId} />;
}
