import { type FormEvent, useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import type { z } from "zod";
import { adminList } from "@/app/lib/admin-api";

export function useAdminDirectory<T extends z.ZodType>(
  path: string,
  schema: T,
  initialFilters: Record<string, string>,
) {
  const [filters, setFilters] = useState(initialFilters);
  const [page, setPage] = useState(1);
  const { mutate: refreshCache } = useSWRConfig();
  const query = new URLSearchParams({ ...filters, page: String(page) });
  const { data, error, isValidating, mutate } = useSWR(`${path}?${query}`, adminList(schema));

  function filter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next: Record<string, string> = {};
    for (const key of Object.keys(initialFilters)) {
      next[key] = String(form.get(key) ?? "").trim();
    }
    setFilters(next);
    setPage(1);
  }

  async function refresh() {
    await Promise.all([mutate(), refreshCache("/api/admin/overview")]);
  }

  return {
    data,
    error,
    isValidating,
    filters,
    filter,
    setPage,
    refresh,
    retry: () => void mutate(),
  };
}
