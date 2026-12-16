import { empty, resource } from "@/app/lib/api/schemas/common";
import { product as productSchema, productDetail } from "@/app/lib/api/schemas/product";
import { useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import { workspaceData, workspaceMutation, workspaceUrl } from "@/app/lib/seller-workspace-api";
import type { ProductContent } from "@/app/lib/seller-workspace-types";
import { useSignInRedirect } from "@/app/ui/use-sign-in-redirect";

export type ProductConfirmation =
  { action: "publish" | "archive" } | { action: "delete"; asset: ProductContent };

export function useRefreshProducts() {
  const { mutate } = useSWRConfig();
  return () => {
    void mutate(
      (key) => typeof key === "string" && key.startsWith(workspaceUrl("seller/products")),
    );
  };
}

export function useProductEditor(productId: string) {
  const list = useSWR(
    workspaceUrl(`seller/products/${productId}`),
    (url) => workspaceData(url, productDetail),
    {
      refreshInterval: (data) =>
        data?.assets.some((asset) => asset.status === "pending") ? 5000 : 0,
    },
  );
  const changed = useRefreshProducts();
  const [confirmation, setConfirmation] = useState<ProductConfirmation>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const [notice, setNotice] = useState("");
  useSignInRedirect(list.error || error);
  function ask(action: ProductConfirmation) {
    setError(undefined);
    setConfirmation(action);
  }
  function close() {
    if (!busy) setConfirmation(undefined);
  }
  async function confirm() {
    if (!confirmation || busy) return;
    setBusy(true);
    setError(undefined);
    try {
      if (confirmation.action === "delete") {
        await workspaceMutation(
          `seller/products/${productId}/assets/${confirmation.asset.id}`,
          "DELETE",
          empty,
        );
      } else {
        await workspaceMutation(
          `seller/products/${productId}/${confirmation.action}`,
          "POST",
          resource(productSchema),
        );
      }
      setNotice(
        confirmation.action === "publish"
          ? "Your product is published."
          : confirmation.action === "archive"
            ? "Your product has been archived."
            : "Content removed.",
      );
      setConfirmation(undefined);
      changed();
    } catch (problem) {
      setError(problem);
    } finally {
      setBusy(false);
    }
  }
  return {
    product: list.data,
    loadError: list.error,
    retry: () => void list.mutate(),
    changed,
    notice,
    ask,
    dialog: { confirmation, confirm, close, busy, error },
  };
}
