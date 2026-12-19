import { afterEach, expect, it, vi } from "vitest";
import {
  installGlobalErrorHandler,
  reportError,
  setErrorReporter,
} from "../src/services/errorReporting";

afterEach(() => setErrorReporter(undefined));

it("forwards errors to the configured reporter without logging the message", () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const reporter = vi.fn();
  setErrorReporter(reporter);
  const error = new TypeError("routine title: private");
  reportError(error, { source: "render" });
  expect(reporter).toHaveBeenCalledWith(error, { source: "render" });
  expect(JSON.stringify(log.mock.calls)).not.toContain("private");
  log.mockRestore();
});

it("never throws when the reporter fails", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  setErrorReporter(() => {
    throw new Error("reporter down");
  });
  expect(() => reportError(new Error("x"), { source: "sync" })).not.toThrow();
});

it("reports uncaught errors and keeps the default handler", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const previous = vi.fn();
  let handler: ((e: unknown, fatal?: boolean) => void) | undefined;
  vi.stubGlobal("ErrorUtils", {
    getGlobalHandler: () => previous,
    setGlobalHandler: (h: typeof handler) => (handler = h),
  });
  const reporter = vi.fn();
  setErrorReporter(reporter);
  installGlobalErrorHandler();
  const error = new Error("boom");
  handler!(error, true);
  expect(reporter).toHaveBeenCalledWith(error, {
    source: "global",
    fatal: true,
  });
  expect(previous).toHaveBeenCalledWith(error, true);
  vi.unstubAllGlobals();
});
