"use client";

import { useRef } from "react";
import { FolderOpen, UploadCloud } from "lucide-react";
import { useUploadRules } from "./use-upload-rules";
import { formatBytes, uploadOptions } from "@/app/lib/seller-workspace-rules";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SellerError } from "./seller-shared";
import { useFileUpload } from "./use-file-upload";

export function FileUploader({ onUploaded }: { onUploaded: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const rules = useUploadRules("standalone");
  const { state, busy, choose, cancel, start } = useFileUpload(onUploaded, rules.formats);
  const { file, phase, progress, retryAt } = state;
  const completing = phase === "completing";
  const retry = phase === "cancelled" || phase === "failed";

  if (!rules.formats)
    return rules.error ? (
      <SellerError error={rules.error} retry={rules.retry} />
    ) : (
      <p role="status">Loading upload limits…</p>
    );
  const { accept, description } = uploadOptions(rules.formats);
  return (
    <section className="mb-6 rounded-2xl border bg-card p-5 md:p-6">
      <div className="mb-4 flex items-center gap-3">
        <span className="rounded-xl bg-secondary p-2.5 text-primary">
          <UploadCloud className="size-5" />
        </span>
        <div>
          <h2 className="text-base">Add to your private library</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Images, documents, audio, video, and ZIP archives
          </p>
        </div>
      </div>
      <div
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          choose(event.dataTransfer.files);
        }}
        className="rounded-xl border-2 border-dashed bg-muted/30 px-5 py-7 text-center"
      >
        <FolderOpen className="mx-auto mb-3 size-7 text-muted-foreground" />
        <p className="mb-2 break-all text-sm font-medium">
          {file?.name ?? "Drop a file here, or choose one"}
        </p>
        <p className="mb-4 text-xs text-muted-foreground">
          {file
            ? formatBytes(file.size)
            : "Files are private and checked before they become available."}
        </p>
        <Input
          ref={input}
          id="library-file"
          type="file"
          aria-label="Library file"
          accept={accept}
          className="hidden"
          disabled={busy}
          onChange={(event) => {
            choose(event.target.files);
            event.target.value = "";
          }}
        />
        <Button variant="outline" disabled={busy} onClick={() => input.current?.click()}>
          {file ? "Choose another file" : "Choose file"}
        </Button>
      </div>
      <p className="my-3 text-xs leading-5 text-muted-foreground">{description}</p>
      {busy && (
        <div className="my-4" role="status">
          <div className="mb-2 flex justify-between text-sm">
            <span>
              {phase === "preparing"
                ? "Preparing upload…"
                : completing
                  ? "Processing your file…"
                  : "Uploading…"}
            </span>
            {phase !== "preparing" && <span>{progress}%</span>}
          </div>
          <progress
            aria-label="Upload progress"
            value={progress}
            max={100}
            className="h-2 w-full accent-primary"
          />
        </div>
      )}
      <SellerError error={state.error} />
      <div role="status" className="text-sm text-primary">
        {phase === "ready" && "Upload complete. Your file is ready."}
        {phase === "cancelled" && "Upload cancelled. Your selected file is still available."}
        {retryAt && `Try again after ${new Date(retryAt).toLocaleTimeString()}.`}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button disabled={!file || busy || !!retryAt} onClick={start}>
          <UploadCloud />
          {retry && file
            ? state.completionId
              ? "Retry processing"
              : "Retry upload"
            : "Upload file"}
        </Button>
        {busy && (
          <Button variant="outline" disabled={completing} onClick={cancel}>
            Cancel upload
          </Button>
        )}
      </div>
    </section>
  );
}
