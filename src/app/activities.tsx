import { Screen } from "@/components/ui/screen";
import { EmptyState } from "@/components/ui/empty-state";

export default function ActivitiesScreen() {
  return (
    <Screen>
      <EmptyState
        title="No activities"
        message="Create an activity to define its schedule and target."
      />
    </Screen>
  );
}
