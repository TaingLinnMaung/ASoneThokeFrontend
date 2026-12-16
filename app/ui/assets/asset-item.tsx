import { File as FileIcon, Trash2, Eye } from "lucide-react";
import { SellerStatus } from "@/app/ui/seller-shared";
import { formatBytes } from "@/app/lib/seller-workspace-rules";
import type { OwnedAsset } from "@/app/lib/seller-workspace-types";
import { Button } from "@/components/ui/button";

export function AssetItem({
  asset,
  onOpen,
  onDelete,
}: {
  asset: OwnedAsset;
  onOpen: (asset: OwnedAsset) => void;
  onDelete: (asset: OwnedAsset) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-4 p-5">
      <span className="rounded-xl bg-secondary p-3 text-primary">
        <FileIcon className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="break-all text-sm font-medium">{asset.original_name}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {formatBytes(asset.size_bytes ?? asset.expected_size_bytes)} · {asset.type}
        </p>
        {asset.failure_reason && (
          <p className="mt-2 text-xs text-destructive">{asset.failure_reason}</p>
        )}
        {asset.status === "pending" && (
          <p className="mt-2 text-xs text-muted-foreground">
            Waiting for upload completion. Unfinished uploads expire automatically.
          </p>
        )}
      </div>
      <SellerStatus status={asset.status} />
      <div className="flex gap-1">
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label={`Open ${asset.original_name}`}
          disabled={asset.status !== "ready"}
          onClick={() => onOpen(asset)}
        >
          <Eye />
        </Button>
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label={`Delete ${asset.original_name}`}
          disabled={asset.status !== "ready"}
          onClick={() => onDelete(asset)}
        >
          <Trash2 />
        </Button>
      </div>
    </div>
  );
}
