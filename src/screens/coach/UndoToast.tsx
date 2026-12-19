import { View, Text, Platform } from "react-native";
import { undo } from "../../domain/engine";
import { useCoach } from "./scope";

/** A short-lived undo bar shown after completing an activity. */
export function UndoToast() {
  const { tr, mutate, c, undoLogId, setUndoLogId, undoTimer } = useCoach();
  if (!undoLogId) return null;
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        position: "absolute",
        left: 16,
        right: 16,
        bottom: Platform.OS === "web" ? 88 : 16,
        alignItems: "center",
      }}
    >
      <View
        style={{
          width: "100%",
          maxWidth: 480,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          paddingVertical: 10,
          paddingHorizontal: 16,
          borderRadius: 16,
          backgroundColor: c.text,
        }}
      >
        <Text style={{ color: c.bg, fontWeight: "700", flexShrink: 1 }}>
          {tr("coach.completedToast")}
        </Text>
        <Text
          accessibilityRole="button"
          onPress={() => {
            const id = undoLogId;
            clearTimeout(undoTimer.current);
            setUndoLogId(null);
            void mutate((next) => undo(next, id));
          }}
          style={{ color: c.bg, fontWeight: "800", padding: 6 }}
        >
          {tr("coach.undo.completion")}
        </Text>
      </View>
    </View>
  );
}
