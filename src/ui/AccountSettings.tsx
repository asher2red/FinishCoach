import { useState } from "react";
import { router } from "expo-router";
import { useAuth, signInWithGoogle } from "../account/auth";
import { signInWithApple } from "../account/apple";
import { AppleSignInButton } from "./AppleSignInButton";
import { cloud } from "../account/client";
import {
  deleteAccount,
  hasWorkspaceData,
  workspaceOf,
} from "../account/repository";
import { repository } from "../data/storage";
import { useStore } from "../data/context";
import { errorMessage, LocalizedError } from "../i18n/core";
import { useI18n } from "../i18n/context";
import { Button, Card, T } from "./design";

export function AccountSettings() {
  const { t, text } = useI18n();
  const { session } = useAuth();
  const { state, mutate, busy, ready, syncStatus, syncNow } = useStore();
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const run = async (action: () => Promise<void>) => {
    setFeedback("");
    setPending(true);
    try {
      await action();
    } catch (error) {
      setFeedback(text(errorMessage(error, "account.loginFailed")));
    } finally {
      setPending(false);
    }
  };
  return (
    <Card>
      <T big>{t("account.title")}</T>
      {!session ? (
        <>
          <T>{t("account.guest")}</T>
          <AppleSignInButton
            disabled={pending}
            onPress={() => void run(signInWithApple)}
          />
          <Button
            title={t("account.google")}
            disabled={pending}
            onPress={() => void run(signInWithGoogle)}
          />
        </>
      ) : (
        <>
          {!!session.user.email && <T>{session.user.email}</T>}
          <T>{t("account.online")}</T>
          <T>
            {syncStatus === "syncing"
              ? t("account.syncSyncing")
              : syncStatus === "offline"
                ? t("account.syncOffline")
                : syncStatus === "error"
                  ? t("account.syncError")
                  : t("account.syncSynced")}
          </T>
          <Button
            title={t("account.syncNow")}
            disabled={pending || busy || syncStatus === "syncing"}
            onPress={() => void syncNow()}
          />
          {ready && !hasWorkspaceData(state) && (
            <Button
              title={t("account.import")}
              disabled={pending || busy}
              onPress={() =>
                void run(async () => {
                  const local = await repository.load();
                  if (!local || !hasWorkspaceData(local)) {
                    setFeedback(t("account.noGuestData"));
                    return;
                  }
                  await mutate((next) => {
                    if (!hasWorkspaceData(next))
                      Object.assign(next, workspaceOf(local));
                  });
                })
              }
            />
          )}
          <Button
            title={t("account.signOut")}
            disabled={pending || busy}
            onPress={() =>
              void run(async () => {
                const { error } = await cloud.auth.signOut({ scope: "local" });
                if (error) throw error;
              })
            }
          />
          {!confirmDelete ? (
            <Button
              title={t("account.delete")}
              disabled={pending || busy}
              onPress={() => setConfirmDelete(true)}
            />
          ) : (
            <>
              <T>{t("account.deleteWarning")}</T>
              <Button
                title={t("account.deleteConfirm")}
                disabled={pending || busy}
                onPress={() =>
                  void run(async () => {
                    try {
                      await deleteAccount(session.user.id);
                    } catch (error) {
                      console.error(
                        "Account deletion failed",
                        error instanceof Error ? error.name : "Error",
                      );
                      throw new LocalizedError("account.deleteFailed");
                    }
                  })
                }
              />
              <Button
                title={t("account.deleteCancel")}
                disabled={pending}
                onPress={() => setConfirmDelete(false)}
              />
            </>
          )}
        </>
      )}
      {!!feedback && <T>{feedback}</T>}
      <Button
        title={t("account.privacy")}
        onPress={() => router.push("/privacy")}
      />
    </Card>
  );
}
