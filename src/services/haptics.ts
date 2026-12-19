import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

/** A short success tap when an activity is completed. Never blocks or fails the action. */
export function completionFeedback(): Promise<void> {
  if (Platform.OS === "web") return Promise.resolve();
  const tap =
    Platform.OS === "android"
      ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm)
      : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  return tap.catch(() => {});
}
