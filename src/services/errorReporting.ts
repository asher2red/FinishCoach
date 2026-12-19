/**
 * One place for unexpected errors. Without a crash-reporting service configured,
 * errors are only logged. To connect one (for example Sentry), call `setErrorReporter`
 * once at startup, and add it to the privacy policy.
 */
export type ErrorReporter = (
  error: unknown,
  context: { source: string; fatal?: boolean },
) => void;

let reporter: ErrorReporter | undefined;

export function setErrorReporter(next: ErrorReporter | undefined) {
  reporter = next;
}

export function reportError(
  error: unknown,
  context: { source: string; fatal?: boolean },
) {
  // Log only the error type: messages can contain user-entered text.
  console.error(
    `Unexpected error (${context.source})`,
    error instanceof Error ? error.name : typeof error,
  );
  try {
    reporter?.(error, context);
  } catch {
    // Reporting must never cause another failure.
  }
}

type GlobalHandler = (error: unknown, isFatal?: boolean) => void;
type ErrorUtilsShape = {
  getGlobalHandler(): GlobalHandler;
  setGlobalHandler(handler: GlobalHandler): void;
};
let installed = false;

/** Reports uncaught JavaScript errors on native, keeping React Native's default handling. */
export function installGlobalErrorHandler() {
  const utils = (globalThis as { ErrorUtils?: ErrorUtilsShape }).ErrorUtils;
  if (installed || !utils) return;
  installed = true;
  const previous = utils.getGlobalHandler();
  utils.setGlobalHandler((error, isFatal) => {
    reportError(error, { source: "global", fatal: isFatal });
    previous(error, isFatal);
  });
}
