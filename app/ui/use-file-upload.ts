"use client";
import { uploadTicket, ownedAsset } from "@/app/lib/api/schemas/asset";
import { resource } from "@/app/lib/api/schemas/common";

import { useEffect, useReducer, useRef } from "react";
import { ApiRequestError } from "@/app/lib/client-api";
import {
  uploadFile,
  workspaceData,
  workspaceMutation,
  workspaceUrl,
} from "@/app/lib/seller-workspace-api";
import {
  type UploadFormats,
  fileFormat,
  validateAssetFile,
} from "@/app/lib/seller-workspace-rules";
import { completionOutcome, initialUpload, retryTime, uploadReducer } from "@/app/lib/upload-state";
import { useSignInRedirect } from "./use-sign-in-redirect";

async function complete(id: string) {
  try {
    const result = await workspaceMutation(`assets/${id}/complete`, "POST", resource(ownedAsset));
    return result.data;
  } catch (error) {
    if (!(error instanceof ApiRequestError) || error.status !== 409) throw error;
    return workspaceData(workspaceUrl(`assets/${id}`), ownedAsset);
  }
}

export function useFileUpload(refresh: () => void, formats?: UploadFormats) {
  const [state, dispatch] = useReducer(uploadReducer, initialUpload);
  const active = useRef<AbortController | null>(null);
  const { phase, file, retryAt } = state;
  const busy = phase === "preparing" || phase === "uploading" || phase === "completing";
  useSignInRedirect(state.error);

  useEffect(() => {
    if (!retryAt) return;
    const timeout = setTimeout(() => dispatch({ type: "unlock" }), retryAt - Date.now());
    return () => clearTimeout(timeout);
  }, [retryAt]);

  useEffect(() => {
    if (!busy) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  useEffect(
    () => () => {
      // Next.js can preserve a hidden page. Leave it in a recoverable state.
      if (!active.current) return;
      active.current.abort();
      active.current = null;
      dispatch({
        type: "fail",
        error: new Error("Upload interrupted. Check the library before retrying."),
      });
    },
    [],
  );

  function choose(files: FileList | null) {
    if (!formats || busy || !files?.length) return;
    const problem =
      files.length > 1 ? "Choose one file at a time." : validateAssetFile(files[0], formats);
    dispatch(
      problem ? { type: "select", error: new Error(problem) } : { type: "select", file: files[0] },
    );
  }

  function cancel() {
    if (phase === "completing" || !active.current) return;
    active.current.abort();
    active.current = null;
    dispatch({ type: "cancel" });
  }

  async function start() {
    if (!file || active.current || retryAt || !formats) return;
    const format = fileFormat(file.name, formats);
    if (!state.completionId && (!format || file.size > format.max_bytes)) {
      dispatch({ type: "select", error: new Error("Upload rules changed. Choose another file.") });
      return;
    }
    const controller = new AbortController();
    active.current = controller;
    const current = () => active.current === controller;
    let id = state.completionId;
    let ticket = state.ticket;
    try {
      if (!id) {
        if (!ticket || !(Date.parse(ticket.upload.expires_at) > Date.now())) {
          dispatch({ type: "prepare" });
          ticket = await workspaceMutation(
            "assets/initiate",
            "POST",
            uploadTicket,
            {
              filename: file.name,
              mime_type: format!.mime,
              expected_size_bytes: file.size,
            },
            controller.signal,
          );
          if (!current()) return;
        }
        dispatch({ type: "transfer", ticket });
        await uploadFile(
          ticket.upload.url,
          "PUT",
          file,
          ticket.upload.headers,
          controller.signal,
          (value) => {
            if (current()) dispatch({ type: "progress", value });
          },
        );
        if (!current()) return;
        id = ticket.data.id;
      }

      // The PUT link can expire while a completed transfer is being validated.
      dispatch({ type: "complete", id });
      const asset = await complete(id);
      if (!current()) return;
      if (asset?.id !== id || !asset.status)
        throw new Error("Unable to confirm upload status. Retry processing.");
      switch (completionOutcome(asset.status)) {
        case "ready":
          dispatch({ type: "ready" });
          break;
        case "retry":
          dispatch({
            type: "fail",
            error: new Error("File is still processing. Retry to check again."),
          });
          break;
        case "correct":
          dispatch({
            type: "fail",
            reset: "file",
            error: new Error(asset.failure_reason || "File rejected. Choose another file."),
          });
          break;
        case "restart":
          dispatch({
            type: "fail",
            reset: "ticket",
            error: new Error("Upload unavailable. Retry to start a new upload."),
          });
      }
    } catch (error) {
      if (!current()) return;
      const problem = error instanceof ApiRequestError ? error : undefined;
      const reset =
        id && problem?.status === 422
          ? "file"
          : (!id && problem?.status === 403) || problem?.status === 404
            ? "ticket"
            : undefined;
      dispatch({
        type: "fail",
        error,
        reset,
        retryAt: problem?.status === 429 ? retryTime(problem.retryAfter, Date.now()) : undefined,
      });
    } finally {
      if (current()) {
        active.current = null;
        refresh();
      }
    }
  }

  return { state, busy, choose, cancel, start };
}
