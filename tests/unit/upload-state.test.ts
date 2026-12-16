import { expect, it } from "vitest";
import { completionOutcome, initialUpload, retryTime, uploadReducer } from "@/app/lib/upload-state";

it("discards the PUT link once only processing remains", () => {
  const state = uploadReducer(initialUpload, { type: "complete", id: "a" });
  expect(uploadReducer(state, { type: "cancel" })).toBe(state);
  expect(uploadReducer(state, { type: "progress", value: 23 })).toBe(state);
  expect(uploadReducer(state, { type: "fail", error: new Error() })).toMatchObject({
    phase: "failed", completionId: "a", progress: 100,
  });
});

it("retains a rate limit when the selection changes", () => {
  const limited = uploadReducer(initialUpload, { type: "fail", error: new Error(), retryAt: 5000 });
  const selected = uploadReducer(limited, { type: "select", file: new File(["test"], "test.txt") });
  expect(selected.retryAt).toBe(5000);
  expect(uploadReducer(selected, { type: "unlock" }).retryAt).toBeUndefined();
});

it("understands both Retry-After formats and ignores invalid or past dates", () => {
  expect(retryTime("30", 500)).toBe(30500);
  expect(retryTime("Thu, 01 Jan 1970 00:00:04 GMT", 500)).toBe(4000);
  expect(retryTime("invalid", 500)).toBeUndefined();
  expect(retryTime("0", 500)).toBeUndefined();
  expect(retryTime(null, 500)).toBeUndefined();
});

it.each([
  ["ready", "ready"], ["pending", "retry"], ["validating", "retry"], ["expired", "restart"],
  ["rejected", "correct"], ["deleting", "restart"], ["deleted", "restart"],
] as const)("maps %s to %s", (status, expected) => {
  expect(completionOutcome(status)).toBe(expected);
});
