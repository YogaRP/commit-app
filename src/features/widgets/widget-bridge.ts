import type { WidgetStreakProps } from "./streak-widget";

type WidgetHandle = {
  updateSnapshot(props: WidgetStreakProps): void;
};

type WidgetRuntime = {
  streakWidgets: WidgetHandle[];
  wideStreakWidgets: WidgetHandle[];
};

type WidgetInteraction = {
  source: string;
  target: string;
};

type WidgetInteractionSubscription = {
  remove(): void;
};

type ExpoWidgetsApi = {
  addUserInteractionListener?: (
    listener: (event: WidgetInteraction) => void,
  ) => WidgetInteractionSubscription;
};

type WidgetPinApi = {
  isPinSupported(): boolean;
  requestPin(slot: number, wide?: boolean): Promise<boolean>;
  getPlacedSlots(): number[];
};

declare const require: (id: string) => unknown;

function isOptionalModuleMissing(error: unknown) {
  return (
    error instanceof Error &&
    (/cannot find (?:native )?module/i.test(error.message) ||
      /native module .* is not available/i.test(error.message))
  );
}

function loadExpoWidgets(): ExpoWidgetsApi | null {
  try {
    return require("expo-widgets") as ExpoWidgetsApi;
  } catch (error) {
    if (isOptionalModuleMissing(error)) return null;
    throw error;
  }
}

function loadWidgetRuntime(): WidgetRuntime | null {
  try {
    return require("./streak-widget") as WidgetRuntime;
  } catch (error) {
    if (isOptionalModuleMissing(error)) return null;
    throw error;
  }
}

function loadWidgetPin(): WidgetPinApi | null {
  try {
    const module = require("../../../modules/commit-widget-pin") as {
      default: WidgetPinApi;
    };
    return module.default;
  } catch (error) {
    if (isOptionalModuleMissing(error)) return null;
    throw error;
  }
}

export function isWidgetRuntimeAvailable() {
  return loadExpoWidgets() !== null && loadWidgetRuntime() !== null;
}

export function updateWidgetSnapshot(
  slot: number,
  props: WidgetStreakProps,
  wide: boolean,
) {
  const runtime = loadWidgetRuntime();
  const widget = (wide ? runtime?.wideStreakWidgets : runtime?.streakWidgets)?.[
    slot - 1
  ];
  if (!widget) return false;
  widget.updateSnapshot(props);
  return true;
}

export function addWidgetInteractionListener(
  listener: (event: WidgetInteraction) => void,
) {
  return loadExpoWidgets()?.addUserInteractionListener?.(listener) ?? null;
}

export function isPinSupported() {
  return loadWidgetPin()?.isPinSupported() ?? false;
}

export async function requestPin(slot: number, wide = false) {
  return (await loadWidgetPin()?.requestPin(slot, wide)) ?? false;
}

export function getPlacedSlots(): number[] | null {
  return loadWidgetPin()?.getPlacedSlots() ?? null;
}
