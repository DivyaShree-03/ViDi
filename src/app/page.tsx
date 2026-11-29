import RaviWorkerScreen from "@/components/RaviWorkerScreen";
import { getDb, getRaviWorkerState } from "@/lib/db";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const db = getDb();
  const initialState = getRaviWorkerState(db);
  return <RaviWorkerScreen initialState={initialState} />;
}
