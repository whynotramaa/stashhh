import { platformStore } from "@/lib/data-store";
import { DashboardPage } from "@/components/dashboard/dashboard-page";

export default function HomePage() {
  const snapshot = platformStore.getSnapshot();
  return <DashboardPage initialData={snapshot} />;
}
