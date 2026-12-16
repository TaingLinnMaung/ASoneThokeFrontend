import { ownedAsset } from "@/app/lib/api/schemas/asset";
import { resource } from "@/app/lib/api/schemas/common";
import { useState } from "react";
import useSWR from "swr";
import { workspaceList, workspaceMutation, workspaceUrl } from "@/app/lib/seller-workspace-api";
import type { OwnedAsset } from "@/app/lib/seller-workspace-types";
import { useSignInRedirect } from "@/app/ui/use-sign-in-redirect";

export function useAssetLibrary() {
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [deleting, setDeleting] = useState<OwnedAsset>();
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<unknown>();
  const list = useSWR(workspaceUrl(`assets?page=${page}`), workspaceList(ownedAsset), {
    refreshInterval: (data) =>
      data?.data.some((asset) => ["pending", "validating", "deleting"].includes(asset.status))
        ? 5000
        : 0,
  });
  useSignInRedirect(list.error || actionError);
  const rows = list.data?.data.filter(
    (asset) =>
      asset.original_name.toLowerCase().includes(query.toLowerCase()) &&
      (status === "all" || asset.status === status),
  );
  async function remove() {
    if (!deleting || busy) return;
    setBusy(true);
    setActionError(undefined);
    try {
      await workspaceMutation(`assets/${deleting.id}`, "DELETE", resource(ownedAsset));
      setDeleting(undefined);
      await list.mutate();
    } catch (error) {
      setActionError(error);
    } finally {
      setBusy(false);
    }
  }

  function requestDeletion(asset: OwnedAsset) {
    setActionError(undefined);
    setDeleting(asset);
  }
  return {
    rows,
    meta: list.data?.meta,
    error: list.error,
    refreshing: list.isValidating,
    refresh: () => void list.mutate(),
    setPage,
    filters: { query, status, setQuery, setStatus },
    requestDeletion,
    deletion: { asset: deleting, busy, actionError, close: () => setDeleting(undefined), remove },
  };
}
