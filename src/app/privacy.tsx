import { Platform, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { privacyText } from "../legal/privacy";
import { useI18n } from "../i18n/context";
import { Button, Card, T, Theme } from "../ui/design";
import { useAppTheme } from "../ui/useAppTheme";

export default function Privacy() {
  const c = useAppTheme();
  const { locale, t } = useI18n();
  const policy = privacyText(locale);
  return (
    <Theme.Provider value={c}>
      <SafeAreaView
        edges={Platform.OS === "web" ? undefined : ["top", "left", "right"]}
        style={{ flex: 1, backgroundColor: c.bg }}
      >
        <ScrollView
          contentContainerStyle={{
            padding: 20,
            paddingBottom: Platform.OS === "web" ? 80 : 24,
            alignItems: "center",
          }}
        >
          <View style={{ width: "100%", maxWidth: 760, gap: 16 }}>
            <Text
              accessibilityRole="header"
              style={{ color: c.text, fontSize: 26, fontWeight: "800" }}
            >
              {policy.title}
            </Text>
            <T>{policy.effective}</T>
            {policy.sections.map((section) => (
              <Card key={section.heading}>
                <T big>{section.heading}</T>
                {section.body.map((paragraph) => (
                  <T key={paragraph}>{paragraph}</T>
                ))}
              </Card>
            ))}
            <Button
              title={t("account.back")}
              onPress={() =>
                router.canGoBack() ? router.back() : router.replace("/settings")
              }
            />
          </View>
        </ScrollView>
      </SafeAreaView>
    </Theme.Provider>
  );
}
