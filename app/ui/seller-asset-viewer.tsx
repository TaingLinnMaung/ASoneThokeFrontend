"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { RefreshCw, Download } from "lucide-react";
import { productLink } from "@/app/lib/api/schemas/asset";
import { resource, signedLink } from "@/app/lib/api/schemas/common";
import { jsonMutation } from "@/app/lib/client-api";
import { workspaceRequest, workspaceUrl } from "@/app/lib/seller-workspace-api";
import { useSignInRedirect } from "@/app/ui/use-sign-in-redirect";
import { SellerError } from "@/app/ui/seller-shared";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
export type PreviewFile = { id: string | number; name: string; mime: string; legacy?: boolean };
export function SellerAssetViewer({ file, onClose }: { file: PreviewFile; onClose: () => void }) {
  const [link, setLink] = useState<{ url: string; download_url?: string; expires_at: string }>();
  const [error, setError] = useState<unknown>();
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const playbackPosition = useRef(0);
  useSignInRedirect(error);
  useEffect(() => {
    const controller = new AbortController();
    const url = workspaceUrl(`assets/${file.id}/access`);
    const linkRequest = file.legacy
      ? workspaceRequest(url, productLink, {
          ...jsonMutation("POST", {}),
          signal: controller.signal,
        })
      : workspaceRequest(url, resource(signedLink), { signal: controller.signal }).then(
          (body) => body.data,
        );
    linkRequest
      .then((value) => {
        if (!controller.signal.aborted) setLink(value);
      })
      .catch((problem) => {
        if (!controller.signal.aborted) setError(problem);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [file.id, file.legacy, revision]);
  function refresh() {
    setError(undefined);
    setLink(undefined);
    setLoading(true);
    setRevision(revision + 1);
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="break-all pr-6">{file.name}</DialogTitle>
          <DialogDescription>
            Private access. Refresh the link if playback or download expires.
          </DialogDescription>
        </DialogHeader>
        <SellerError error={error} retry={refresh} />
        {loading && (
          <p role="status" className="py-8 text-center text-sm text-muted-foreground">
            Preparing secure access…
          </p>
        )}
        {link && (
          <>
            <div className="overflow-hidden rounded-lg bg-muted">
              {file.mime.startsWith("video/") ? (
                <video
                  key={link.url}
                  controls
                  playsInline
                  onTimeUpdate={(event) => {
                    playbackPosition.current = event.currentTarget.currentTime;
                  }}
                  onLoadedMetadata={(event) => {
                    event.currentTarget.currentTime = Math.min(
                      playbackPosition.current,
                      event.currentTarget.duration || 0,
                    );
                  }}
                  preload="metadata"
                  src={link.url}
                  className="max-h-[55dvh] w-full"
                  onError={() =>
                    setError(new Error("Playback could not load. Refresh the link and try again."))
                  }
                />
              ) : file.mime.startsWith("audio/") ? (
                <audio
                  key={link.url}
                  controls
                  preload="metadata"
                  src={link.url}
                  className="w-full"
                />
              ) : file.mime.startsWith("image/") ? (
                <Image
                  unoptimized
                  src={link.url}
                  alt={file.name}
                  width={900}
                  height={600}
                  className="max-h-[55dvh] w-full object-contain"
                />
              ) : (
                <p className="p-8 text-center text-sm text-muted-foreground">
                  {file.mime === "application/zip"
                    ? "ZIP archive available for download."
                    : "This document is available as a download."}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">
                Link expires at{" "}
                {new Date(link.expires_at).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
              <div className="flex gap-2">
                <Button variant="outline" onClick={refresh}>
                  <RefreshCw />
                  Refresh link
                </Button>
                <Button asChild>
                  <a
                    href={link.download_url ?? link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    referrerPolicy="no-referrer"
                  >
                    <Download />
                    {link.download_url || file.mime === "application/zip"
                      ? "Download file"
                      : "Open file"}
                  </a>
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
