export type WidgetLayout = "compact" | "wide";

/**
 * Approximate number of characters that stay readable in the compact (2x2)
 * widget's single-line title at its 13sp title size. Titles longer than this
 * are recommended the Wide (4x2) widget instead.
 */
export const COMPACT_TITLE_MAX_LENGTH = 13;

export function widgetTitle(name: string, kind: "activity" | "group") {
  return kind === "group" ? `GRUP · ${name}` : name;
}

/**
 * Android widget sizes are fixed per provider and cannot be changed at runtime
 * (`WidgetEnvironment` only exposes `colorScheme`). The app therefore requests
 * the variant whose size matches the title length when it asks the launcher to
 * pin the widget, and surfaces the recommendation in Settings.
 */
export function recommendedWidgetLayout(
  name: string,
  kind: "activity" | "group",
): WidgetLayout {
  const length = widgetTitle(name, kind).length;
  return length > COMPACT_TITLE_MAX_LENGTH ? "wide" : "compact";
}

export function widgetLayoutLabel(layout: WidgetLayout) {
  return layout === "wide" ? "Wide (4x2)" : "Compact (2x2)";
}

export function widgetPickerName(slotIndex: number, layout: WidgetLayout) {
  return layout === "wide"
    ? `Commit Streak ${slotIndex} Wide (4x2)`
    : `Commit Streak ${slotIndex} (2x2)`;
}
