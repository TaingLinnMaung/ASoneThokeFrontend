import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ProductDetail } from "@/app/lib/seller-workspace-types";
import type { ProductConfirmation } from "./use-product-editor";

export function ProductPublishChecklist({
  product,
  ask,
}: {
  product: ProductDetail;
  ask: (action: ProductConfirmation) => void;
}) {
  const { assets } = product;
  const allReady = assets.length > 0 && assets.every((asset) => asset.status === "ready");
  const hasPrivateContent = assets.some((asset) => asset.status === "ready" && !asset.is_preview);
  const publishable = allReady && hasPrivateContent && !product.blocked_at;
  return (
    <aside className="space-y-5 rounded-xl border bg-card p-5">
      <h2 className="text-base">Publishing checklist</h2>
      {[
        { label: "Product details saved", done: true },
        { label: "At least one content file", done: assets.length > 0 },
        { label: "All content checks complete", done: allReady },
        { label: "Non-preview content included", done: hasPrivateContent },
      ].map((item) => (
        <div key={item.label} className="flex gap-2 text-sm">
          <CheckCircle2
            className={`size-4 shrink-0 ${item.done ? "text-emerald-600" : "text-muted-foreground/40"}`}
          />
          <span className="text-muted-foreground">{item.label}</span>
        </div>
      ))}
      <p className="text-xs leading-5 text-muted-foreground">
        Save any changes before publishing. Your product will be listed for free.
      </p>
      <Button
        className="w-full"
        disabled={!publishable || product.status === "published"}
        onClick={() => {
          ask({ action: "publish" });
        }}
      >
        {product.status === "published" ? "Published" : "Publish product"}
      </Button>
      {product.status === "published" && (
        <Button
          variant="outline"
          className="w-full"
          onClick={() => {
            ask({ action: "archive" });
          }}
        >
          Archive product
        </Button>
      )}
      <p className="text-xs leading-5 text-muted-foreground">
        Archiving hides the product from new visitors. Existing access is retained.
      </p>
    </aside>
  );
}
