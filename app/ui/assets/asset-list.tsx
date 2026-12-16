import { SellerError, SellerEmpty, SellerLoading } from "@/app/ui/seller-shared";
import type { OwnedAsset } from "@/app/lib/seller-workspace-types";
import { AssetItem } from "./asset-item";

export function AssetList({
  rows,
  total,
  error,
  retry,
  onOpen,
  onDelete,
}: {
  rows?: OwnedAsset[];
  total?: number;
  error: unknown;
  retry: () => void;
  onOpen: (asset: OwnedAsset) => void;
  onDelete: (asset: OwnedAsset) => void;
}) {
  if (error)
    return (
      <div className="p-5">
        <SellerError error={error} retry={retry} />
      </div>
    );
  if (!rows)
    return (
      <div className="p-5">
        <SellerLoading />
      </div>
    );
  if (!rows.length)
    return (
      <SellerEmpty
        title={
          total ? "No matching files on this page" : "Your library is ready for its first file"
        }
      >
        {total
          ? "Try another search, status, or page."
          : "Choose a file above to begin. You can check its progress here after uploading."}
      </SellerEmpty>
    );
  return (
    <div className="divide-y">
      {rows.map((asset) => (
        <AssetItem key={asset.id} asset={asset} onOpen={onOpen} onDelete={onDelete} />
      ))}
    </div>
  );
}
