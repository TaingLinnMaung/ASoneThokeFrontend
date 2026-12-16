"use client";
import { adminSeller } from "@/app/lib/api/schemas/admin";
import { useState } from "react";
import type { AdminSeller } from "@/app/lib/admin-types";
import { EmptyList } from "@/app/ui/admin-shared";
import { useAdminDirectory } from "./admin/use-admin-directory";
import { DirectoryResults } from "./admin/directory-results";
import { ReviewSeller } from "./admin/review-seller-dialog";
import { SellerFilters } from "./admin/seller-filters";
import { SellerTable } from "./admin/seller-table";

export function SellerRequests() {
  const [selected, setSelected] = useState<AdminSeller | null>(null);
  const [notice, setNotice] = useState("");
  const { data, error, isValidating, filter, setPage, refresh, retry, filters } = useAdminDirectory(
    "/api/admin/seller-profiles",
    adminSeller,
    { q: "", status: "pending" },
  );
  async function saved() {
    setNotice("Seller decision saved.");
    await refresh();
  }
  function select(record: AdminSeller) {
    setNotice("");
    setSelected(record);
  }
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Seller management
        </p>
        <h1 className="mb-2 mt-3">Seller requests</h1>
        <p className="text-sm text-muted-foreground">
          Review new applications and manage seller access to the marketplace.
        </p>
      </div>
      <SellerFilters filter={filter} isValidating={isValidating} />
      {notice && (
        <p className="text-sm text-primary" role="status">
          {notice}
        </p>
      )}
      <DirectoryResults
        error={error}
        retry={retry}
        meta={data?.meta}
        busy={isValidating}
        onPage={setPage}
      >
        {data &&
          (data.data.length === 0 ? (
            <EmptyList
              title={
                filters.status === "pending" && !filters.q
                  ? "No requests waiting"
                  : "No sellers found"
              }
              description="New applications appear here. Try another search or status to browse existing sellers."
            />
          ) : (
            <SellerTable rows={data.data} select={select} />
          ))}
      </DirectoryResults>
      {selected && (
        <ReviewSeller
          key={selected.id}
          seller={selected}
          close={() => setSelected(null)}
          saved={saved}
        />
      )}
    </div>
  );
}
