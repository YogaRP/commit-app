import { Screen } from "@/components/ui/screen";
import { EmptyState } from "@/components/ui/empty-state";

export default function GroupsScreen() {
  return (
    <Screen>
      <EmptyState
        title="No groups"
        message="Create a Together Streak group after adding activities."
      />
    </Screen>
  );
}
