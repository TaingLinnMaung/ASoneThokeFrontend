import { resource } from "@/app/lib/api/schemas/common";
import {
  category as categorySchema,
  product as productSchema,
} from "@/app/lib/api/schemas/product";
import { type FormEvent, useState } from "react";
import useSWR from "swr";
import { Save } from "lucide-react";
import { SellerError } from "@/app/ui/seller-shared";
import { workspaceData, workspaceMutation, workspaceUrl } from "@/app/lib/seller-workspace-api";
import type { SellerProduct } from "@/app/lib/seller-workspace-types";
import { useSignInRedirect } from "@/app/ui/use-sign-in-redirect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

export function ProductForm({
  product,
  saved,
}: {
  product?: SellerProduct;
  saved: (product: SellerProduct) => void;
}) {
  const categories = useSWR(workspaceUrl("categories"), (url) =>
    workspaceData(url, categorySchema.array()),
  );
  const [title, setTitle] = useState(product?.title ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!!product);
  const [category, setCategory] = useState(product?.category.id.toString() ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [error, setError] = useState<unknown>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  useSignInRedirect(error || categories.error);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(undefined);
    setNotice("");
    try {
      const result = await workspaceMutation(
        product ? `seller/products/${product.id}` : "seller/products",
        product ? "PATCH" : "POST",
        resource(productSchema),
        { title, slug, description, category_id: Number(category), price_mmk: 0 },
      );
      saved(result.data);
      setNotice("Product details saved.");
    } catch (problem) {
      setError(problem);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={save} className="space-y-5 rounded-xl border bg-card p-5 md:p-6">
      <h2 className="text-base">Product details</h2>
      <div className="field">
        <Label htmlFor="product-title">Title</Label>
        <Input
          id="product-title"
          required
          maxLength={255}
          value={title}
          placeholder="e.g. A beginner’s guide to photography"
          onChange={(event) => {
            setTitle(event.target.value);
            if (!slugTouched)
              setSlug(
                event.target.value
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, "-")
                  .replace(/^-|-$/g, ""),
              );
          }}
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="field">
          <Label htmlFor="product-slug">Product slug</Label>
          <Input
            id="product-slug"
            required
            maxLength={255}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            value={slug}
            onChange={(event) => {
              setSlugTouched(true);
              setSlug(event.target.value);
            }}
            aria-describedby="slug-help"
          />
          <p id="slug-help" className="text-xs text-muted-foreground">
            Lowercase English letters, numbers, and hyphens.
          </p>
        </div>
        <div className="field">
          <Label htmlFor="product-category">Category</Label>
          <NativeSelect
            id="product-category"
            required
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <NativeSelectOption value="">Choose a category</NativeSelectOption>
            {categories.data?.map((item) => (
              <NativeSelectOption key={item.id} value={item.id}>
                {item.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          {categories.data?.length === 0 && (
            <p className="text-xs text-muted-foreground">
              No categories are available yet. A category must be enabled before you can create a
              product.
            </p>
          )}
        </div>
      </div>
      <div className="field">
        <Label htmlFor="product-description">Description</Label>
        <Textarea
          id="product-description"
          rows={6}
          maxLength={50000}
          value={description}
          placeholder="What will people learn or receive? Who is this for?"
          onChange={(event) => setDescription(event.target.value)}
        />
      </div>
      <div className="flex items-center justify-between rounded-lg bg-muted/60 p-4">
        <div>
          <p className="text-sm font-medium">Price</p>
          <p className="mt-1 text-xs text-muted-foreground">Paid checkout is not available yet.</p>
        </div>
        <span className="font-semibold">Free · 0 MMK</span>
      </div>
      <SellerError error={categories.error} retry={() => void categories.mutate()} />
      <SellerError error={error} />
      {notice && (
        <p role="status" className="text-sm text-primary">
          {notice}
        </p>
      )}
      <Button type="submit" disabled={busy || !categories.data?.length}>
        <Save />
        {busy ? "Saving…" : product ? "Save details" : "Create draft"}
      </Button>
    </form>
  );
}
