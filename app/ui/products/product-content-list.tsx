import { useState } from "react";
import {
  FileText,
  FileArchive,
  FileAudio,
  FileImage,
  FileVideo,
  Eye,
  Pencil,
  Trash2,
} from "lucide-react";
import { SellerStatus, SellerEmpty } from "@/app/ui/seller-shared";
import { SellerAssetViewer, type PreviewFile } from "@/app/ui/seller-asset-viewer";
import { formatBytes } from "@/app/lib/seller-workspace-rules";
import type { ProductContent, ProductDetail } from "@/app/lib/seller-workspace-types";
import { Button } from "@/components/ui/button";
import { ProductContentUpload } from "./product-content-upload";
import { ProductContentEditor } from "./product-content-editor";

function ContentIcon({ mime }: { mime: string }) {
  const Icon =
    mime === "application/zip"
      ? FileArchive
      : mime.startsWith("audio/")
        ? FileAudio
        : mime.startsWith("image/")
          ? FileImage
          : mime.startsWith("video/")
            ? FileVideo
            : FileText;
  return <Icon className="size-5 shrink-0 text-primary" />;
}

export function ProductContentList({
  product,
  changed,
  remove,
}: {
  product: ProductDetail;
  changed: () => void;
  remove: (asset: ProductContent) => void;
}) {
  const assets = product.assets;
  const [preview, setPreview] = useState<PreviewFile>();
  const [editing, setEditing] = useState<ProductContent>();
  return (
    <>
      <section className="overflow-hidden rounded-xl border bg-card">
        <div className="border-b p-5">
          <h2 className="text-base">Product content</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {assets.length} file{assets.length === 1 ? "" : "s"} · Ordered as shown to your audience
          </p>
        </div>
        {!assets.length ? (
          <SellerEmpty title="Give your product something to share">
            Add at least one non-preview file before publishing.
          </SellerEmpty>
        ) : (
          <div className="divide-y">
            {assets.map((asset) => (
              <div key={asset.id} className="flex flex-wrap items-center gap-3 p-5">
                <ContentIcon mime={asset.mime_type} />
                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm font-medium">{asset.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatBytes(asset.size_bytes)} · Order {asset.sort_order}
                    {asset.is_preview ? " · Public preview" : " · Product access"}
                  </p>
                </div>
                <SellerStatus status={asset.status} />
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Preview ${asset.title}`}
                    disabled={asset.status !== "ready"}
                    onClick={() =>
                      setPreview({
                        id: asset.id,
                        name: asset.title,
                        mime: asset.mime_type,
                        legacy: true,
                      })
                    }
                  >
                    <Eye />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Edit ${asset.title}`}
                    onClick={() => setEditing(asset)}
                  >
                    <Pencil />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Remove ${asset.title}`}
                    disabled={product.status !== "draft" && asset.status === "ready"}
                    onClick={() => {
                      remove(asset);
                    }}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
        {product.status === "draft" ? (
          <ProductContentUpload productId={product.id} changed={changed} />
        ) : (
          <p className="border-t p-5 text-xs leading-6 text-muted-foreground">
            Published content is preserved for your audience. Titles, ordering, and preview settings
            can still be edited.
          </p>
        )}
      </section>
      {preview && (
        <SellerAssetViewer key={preview.id} file={preview} onClose={() => setPreview(undefined)} />
      )}
      {editing && (
        <ProductContentEditor
          key={editing.id}
          productId={product.id}
          asset={editing}
          close={() => setEditing(undefined)}
          changed={changed}
        />
      )}
    </>
  );
}
