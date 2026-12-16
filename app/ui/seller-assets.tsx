"use client";
import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { SellerHeading } from "@/app/ui/seller-shared";
import { ListPagination } from "@/app/ui/admin-shared";
import { SellerAssetViewer, type PreviewFile } from "@/app/ui/seller-asset-viewer";
import type { OwnedAsset } from "@/app/lib/seller-workspace-types";
import { FileUploader } from "@/app/ui/file-uploader";
import { Button } from "@/components/ui/button";
import { AssetDeleteDialog } from "./assets/asset-delete-dialog";
import { AssetList } from "./assets/asset-list";
import { AssetFilters } from "./assets/asset-filters";
import { useAssetLibrary } from "./assets/use-asset-library";

export function SellerAssets() {
  const library = useAssetLibrary();
  const [preview, setPreview] = useState<PreviewFile>();
  function openFile(asset: OwnedAsset) {
    setPreview({ id: asset.id, name: asset.original_name, mime: asset.mime_type });
  }
  return (
    <>
      <SellerHeading
        title="File library"
        description="Prepare and manage your private files. Product content is uploaded separately from the product editor."
        action={
          <Button variant="outline" disabled={library.refreshing} onClick={library.refresh}>
            <RefreshCw />
            Refresh
          </Button>
        }
      />
      <FileUploader onUploaded={library.refresh} />
      <section className="overflow-hidden rounded-xl border bg-card">
        <AssetFilters {...library.filters} />
        <AssetList
          rows={library.rows}
          total={library.meta?.total}
          error={library.error}
          retry={library.refresh}
          onOpen={openFile}
          onDelete={library.requestDeletion}
        />
        {library.meta && (
          <ListPagination meta={library.meta} busy={library.refreshing} onPage={library.setPage} />
        )}
      </section>
      {preview && (
        <SellerAssetViewer key={preview.id} file={preview} onClose={() => setPreview(undefined)} />
      )}
      <AssetDeleteDialog {...library.deletion} />
    </>
  );
}
