import { LanguageSettings } from "../ui/LanguageSettings";
import { View, Text, ScrollView, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Theme, T, Card, Row, Button } from "../ui/design";
import { PurchaseSettings } from "../ui/PurchaseSettings";
import { purchaseTestVisible } from "../purchases/config";
import { ThemeSettings } from "../ui/ThemeSettings";
import { BrandMark } from "../ui/BrandMark";
import { MenuNavigation } from "../navigation/MenuNavigation";
import { AccountSettings } from "../ui/AccountSettings";
import { NotificationSettings } from "../ui/NotificationSettings";
import { BackupSettings } from "../ui/BackupSettings";
import { CoachProvider, useCoachScope } from "./coach/scope";
import { TodayPage } from "./coach/TodayPage";
import { RoutinesPage } from "./coach/RoutinesPage";
import { HistoryPage } from "./coach/HistoryPage";
import { StatisticsPage } from "./coach/StatisticsPage";
import { ProjectsPage } from "./coach/ProjectsPage";
import { UndoToast } from "./coach/UndoToast";
import { Editors } from "./coach/Editors";

export default function Coach({ section = "오늘" }: { section?: string }) {
  const scope = useCoachScope(section);
  const {
    tr,
    text,
    locale,
    hydrated,
    ready,
    busy,
    error,
    notice,
    reload,
    clearError,
    c,
    page,
    setPage,
    message,
    setMessage,
  } = scope;
  return (
    <CoachProvider value={scope}>
      <Theme.Provider value={c}>
        <SafeAreaView
          testID="app-shell"
          edges={Platform.OS === "web" ? undefined : ["top", "left", "right"]}
          style={{ flex: 1, backgroundColor: c.bg }}
        >
          <ScrollView
            testID="screen-scroll"
            style={{ flex: 1 }}
            contentContainerStyle={{
              padding: 20,
              paddingBottom: Platform.OS === "web" ? 80 : 24,
              alignItems: "center",
            }}
          >
            <View style={{ width: "100%", maxWidth: 960, gap: 22 }}>
              <Row>
                <BrandMark />
                <Button
                  title={tr("coach.notification.settings")}
                  icon="bell"
                  onPress={() => setPage("설정")}
                />
              </Row>
              <MenuNavigation activePage={page} />
              <View>
                <Text style={{ color: c.muted }}>
                  {hydrated
                    ? new Date().toLocaleDateString(locale, {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                        weekday: "long",
                      })
                    : "\u00a0"}
                </Text>
                <T big>
                  {page === "오늘"
                    ? tr("coach.ready.to.finish.one.thing.today")
                    : page === "루틴"
                      ? tr("coach.build.consistency.with.routines")
                      : page === "기록"
                        ? tr("coach.your.progress.recorded")
                        : page === "통계"
                          ? tr("coach.see.how.far.you.ve.come")
                          : page === "설정"
                            ? tr("coach.make.finish.coach.your.own")
                            : tr("coach.take.your.projects.to.the.finish")}
                </T>
              </View>
              {!!error && (
                <Card>
                  <T>{text(error)}</T>
                  <Button
                    title={
                      ready ? tr("common.close") : tr("coach.reopen.storage")
                    }
                    onPress={() => (ready ? clearError() : void reload())}
                  />
                </Card>
              )}
              {!!(message || notice) && (
                <Card>
                  <T>{text(message || notice)}</T>
                  {!!message && (
                    <Button
                      title={tr("common.confirm")}
                      onPress={() => setMessage("")}
                    />
                  )}
                </Card>
              )}
              {page === "설정" && <AccountSettings />}
              {!ready ? (
                <T>{tr("coach.preparing.storage")}</T>
              ) : (
                <>
                  {page === "오늘" && <TodayPage />}
                  {page === "루틴" && <RoutinesPage />}
                  {page === "기록" && <HistoryPage />}
                  {page === "설정" && (
                    <>
                      <LanguageSettings />
                      <ThemeSettings />
                      {purchaseTestVisible && <PurchaseSettings />}
                      <NotificationSettings />
                      <BackupSettings />
                    </>
                  )}
                  {page === "통계" && <StatisticsPage />}
                  {page === "프로젝트" && <ProjectsPage />}
                </>
              )}
              <Text style={{ color: c.muted }}>
                {busy
                  ? tr("coach.saving")
                  : tr("coach.saved.on.this.device.go.at.your.own.pace")}
                {Platform.OS === "web"
                  ? tr("coach.clearing.browser.data.also.deletes.your.records")
                  : ""}
              </Text>
            </View>
          </ScrollView>
          <UndoToast />
          <Editors />
        </SafeAreaView>
      </Theme.Provider>
    </CoachProvider>
  );
}
