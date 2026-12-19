import { useEffect } from "react";
import { Pressable, Text, View } from "react-native";
import type { ErrorBoundaryProps } from "expo-router";
import { getLocales } from "expo-localization";
import { formatRaw, resolveLocale } from "../i18n/core";
import { reportError } from "../services/errorReporting";

/**
 * Shown instead of a blank screen when a screen throws while rendering.
 * It cannot rely on the app's theme or language providers, which may be what failed.
 */
export function AppErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    reportError(error, { source: "render" });
  }, [error]);
  const locale = resolveLocale(
    undefined,
    getLocales().map((item) => item.languageTag),
  );
  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
        gap: 16,
        backgroundColor: "#F7F5EF",
      }}
    >
      <Text
        accessibilityRole="header"
        style={{ fontSize: 22, fontWeight: "800", color: "#1F2421" }}
      >
        {formatRaw(locale, "errors.screenCrashedTitle")}
      </Text>
      <Text style={{ fontSize: 16, color: "#4A524D", textAlign: "center" }}>
        {formatRaw(locale, "errors.screenCrashedBody")}
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => void retry()}
        style={{
          paddingVertical: 12,
          paddingHorizontal: 20,
          borderRadius: 14,
          backgroundColor: "#1F2421",
        }}
      >
        <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>
          {formatRaw(locale, "errors.tryAgain")}
        </Text>
      </Pressable>
    </View>
  );
}
