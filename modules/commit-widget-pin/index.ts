import { requireNativeModule } from "expo-modules-core";

export type CommitWidgetPinModule = {
  isPinSupported(): boolean;
  requestPin(slot: number, wide?: boolean): Promise<boolean>;
  getPlacedSlots(): number[];
};

export default requireNativeModule<CommitWidgetPinModule>("CommitWidgetPin");
