import type { OwnedAsset, UploadTicket } from "./seller-workspace-types";

export type UploadState = {
  phase: "idle" | "preparing" | "uploading" | "completing" | "cancelled" | "failed" | "ready";
  file?: File;
  ticket?: UploadTicket;
  completionId?: string;
  progress: number;
  error?: unknown;
  retryAt?: number;
};

type Action =
  | { type: "select"; file?: File; error?: Error }
  | { type: "prepare" }
  | { type: "transfer"; ticket: UploadTicket }
  | { type: "progress"; value: number }
  | { type: "complete"; id: string }
  | { type: "cancel" }
  | { type: "ready" }
  | { type: "fail"; error: unknown; reset?: "ticket" | "file"; retryAt?: number }
  | { type: "unlock" };

export const initialUpload: UploadState = { phase: "idle", progress: 0 };

export function uploadReducer(state: UploadState, action: Action): UploadState {
  switch (action.type) {
    case "select":
      return { ...initialUpload, file: action.file, error: action.error, retryAt: state.retryAt };
    case "prepare":
      return { phase: "preparing", file: state.file, progress: 0 };
    case "transfer":
      return { phase: "uploading", file: state.file, progress: 0, ticket: action.ticket };
    case "progress":
      return state.phase === "uploading" ? { ...state, progress: action.value } : state;
    case "complete":
      return { phase: "completing", file: state.file, progress: 100, completionId: action.id };
    case "cancel":
      return state.phase === "preparing" || state.phase === "uploading"
        ? { ...state, phase: "cancelled", progress: 0 } : state;
    case "ready":
      return { ...initialUpload, phase: "ready" };
    case "fail":
      return {
        ...state, phase: "failed", error: action.error, retryAt: action.retryAt,
        ...(action.reset ? { ticket: undefined, completionId: undefined } : {}),
        ...(action.reset === "file" ? { file: undefined } : {}),
      };
    case "unlock":
      return { ...state, retryAt: undefined };
  }
}

export function retryTime(header: string | null | undefined, now: number) {
  if (!header) return;
  const until = /^\d+$/.test(header) ? now + Number(header) * 1000 : Date.parse(header);
  return until > now ? until : undefined;
}

export function completionOutcome(status: OwnedAsset["status"]) {
  switch (status) {
    case "ready": return "ready";
    case "pending":
    case "validating": return "retry";
    case "rejected": return "correct";
    default: return "restart";
  }
}
