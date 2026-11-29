import OwnerScreen from "@/components/OwnerScreen";
import { getDb } from "@/lib/db";
import { getOwnerDashboardState } from "@/lib/coverage";

export const dynamic = "force-dynamic";

export default function OwnerPage() {
  const db = getDb();
  const initialState = getOwnerDashboardState(db);
  return <OwnerScreen initialState={initialState} />;
}
