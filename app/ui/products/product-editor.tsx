import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { SellerApproval } from "@/app/ui/seller-shell";
import { SellerHeading, SellerStatus, SellerError, SellerLoading } from "@/app/ui/seller-shared";
import { ProductForm } from "./product-form";
import { ProductContentList } from "./product-content-list";
import { ProductPublishChecklist } from "./product-publish-checklist";
import { ProductConfirmationDialog } from "./product-confirmation-dialog";
import { useProductEditor, useRefreshProducts } from "./use-product-editor";

function BackToProducts() {
  return (
    <Link
      href="/seller/products"
      className="mb-5 inline-flex items-center gap-2 text-sm text-muted-foreground"
    >
      <ArrowLeft className="size-4" />
      All products
    </Link>
  );
}

function ExistingProduct({ productId }: { productId: string }) {
  const { product, loadError, retry, changed, notice, ask, dialog } = useProductEditor(productId);
  if (loadError) return <SellerError error={loadError} retry={retry} />;
  if (!product) return <SellerLoading />;
  return (
    <>
      <BackToProducts />
      <SellerHeading
        title={product.title}
        description="Shape your product, organize its content, and choose when it goes live."
        action={<SellerStatus status={product.status} />}
      />
      {notice && (
        <p
          role="status"
          className="mb-5 rounded-lg bg-secondary p-3 text-sm text-secondary-foreground"
        >
          {notice}
        </p>
      )}
      <div className="grid items-start gap-6 xl:grid-cols-[1fr_18rem]">
        <div className="min-w-0 space-y-6">
          <ProductForm key={product.id} product={product} saved={changed} />
          <ProductContentList
            product={product}
            changed={changed}
            remove={(asset) => ask({ action: "delete", asset })}
          />
        </div>
        <ProductPublishChecklist product={product} ask={ask} />
      </div>
      <ProductConfirmationDialog {...dialog} />
    </>
  );
}

function NewProduct() {
  const router = useRouter();
  const refreshProducts = useRefreshProducts();
  return (
    <>
      <BackToProducts />
      <SellerHeading
        title="Create a product"
        description="Start with the essentials. You can add files and publish after saving your draft."
      />
      <div className="max-w-3xl">
        <ProductForm
          saved={(product) => {
            refreshProducts();
            router.push(`/seller/products/${product.id}`);
          }}
        />
      </div>
    </>
  );
}

export function SellerProductEditor({ productId }: { productId?: string }) {
  return (
    <SellerApproval>
      {productId ? <ExistingProduct productId={productId} /> : <NewProduct />}
    </SellerApproval>
  );
}
