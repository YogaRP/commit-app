import { Screen } from "@/components/ui/screen";
import { EmptyState } from "@/components/ui/empty-state";

export default function HistoryScreen() {
  return (
    <Screen>
      <EmptyState
        title="No history"
        message="Completed and missed commitments will appear here."
      />
    </Screen>
  );
}
