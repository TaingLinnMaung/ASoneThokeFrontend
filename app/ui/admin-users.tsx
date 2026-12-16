"use client";
import { adminUser } from "@/app/lib/api/schemas/admin";
import { useState } from "react";
import type { AdminUser } from "@/app/lib/admin-types";
import { useAdminUser } from "@/app/ui/admin-shell";
import { EmptyList } from "@/app/ui/admin-shared";
import { useAdminDirectory } from "./admin/use-admin-directory";
import { DirectoryResults } from "./admin/directory-results";
import { ManageUser } from "./admin/manage-user-dialog";
import { UserFilters } from "./admin/user-filters";
import { UserTable } from "./admin/user-table";

export function AdminUsers() {
  const canManage = useAdminUser().role === "super-admin";
  const [selected, setSelected] = useState<AdminUser | null>(null);
  const [notice, setNotice] = useState("");
  const { data, error, isValidating, filter, setPage, refresh, retry } = useAdminDirectory(
    "/api/admin/users",
    adminUser,
    { q: "", role: "", status: "" },
  );
  async function saved() {
    setNotice("User account updated.");
    await refresh();
  }
  function select(record: AdminUser) {
    setNotice("");
    setSelected(record);
  }
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Community</p>
        <h1 className="mb-2 mt-3">Users</h1>
        <p className="text-sm text-muted-foreground">
          {canManage
            ? "Find accounts, manage platform roles, and control account access."
            : "Browse registered accounts and their current roles. Only super admins can change account access."}
        </p>
      </div>
      <UserFilters filter={filter} isValidating={isValidating} />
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
              title="No matching users"
              description="Try another name, email address, role or account status."
            />
          ) : (
            <UserTable rows={data.data} select={select} />
          ))}
      </DirectoryResults>
      {selected && (
        <ManageUser
          key={selected.id}
          user={selected}
          close={() => setSelected(null)}
          saved={saved}
        />
      )}
    </div>
  );
}
