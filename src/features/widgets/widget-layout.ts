export type WidgetLayout = "compact" | "wide";

/**
 * Groups use the Wide (4x2) layout so the member list stays visible.
 * Individual activities use the Compact (2x2) layout; long titles are
 * truncated with an ellipsis instead of switching to Wide.
 */
export const DEFAULT_WIDGET_LAYOUT: WidgetLayout = "compact";

export function widgetLayoutForTarget(
  kind: "activity" | "group",
): WidgetLayout {
  return kind === "group" ? "wide" : DEFAULT_WIDGET_LAYOUT;
}

export function widgetLayoutLabel(
  layout: WidgetLayout = DEFAULT_WIDGET_LAYOUT,
) {
  return layout === "wide" ? "Wide (4x2)" : "Compact (2x2)";
}

export function widgetPickerName(
  slotIndex: number,
  layout: WidgetLayout = DEFAULT_WIDGET_LAYOUT,
) {
  return layout === "wide"
    ? `Commit Streak ${slotIndex} Wide (4x2)`
    : `Commit Streak ${slotIndex} (2x2)`;
}
