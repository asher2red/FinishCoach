import { useEffect, useState } from "react";
import * as AppleAuthentication from "expo-apple-authentication";
import { appleSignInAvailable } from "../account/apple";
import { useAppTheme } from "./useAppTheme";

/** Apple's own button, as the Human Interface Guidelines require. */
export function AppleSignInButton({
  disabled,
  onPress,
}: {
  disabled: boolean;
  onPress: () => void;
}) {
  const c = useAppTheme();
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    let active = true;
    void appleSignInAvailable().then(
      (value) => active && setAvailable(value),
      () => {},
    );
    return () => {
      active = false;
    };
  }, []);
  if (!available) return null;
  return (
    <AppleAuthentication.AppleAuthenticationButton
      buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
      buttonStyle={
        c.dark
          ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
          : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
      }
      cornerRadius={14}
      style={{ width: "100%", height: 48, opacity: disabled ? 0.5 : 1 }}
      onPress={() => {
        if (!disabled) onPress();
      }}
    />
  );
}
