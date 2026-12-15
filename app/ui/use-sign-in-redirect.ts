"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useSWRConfig } from "swr";
import { ApiRequestError } from "@/app/lib/client-api";

export function useSignInRedirect(error: unknown) {
  const router = useRouter();
  const { unload } = useSWRConfig();
  const unauthorized = error instanceof ApiRequestError && error.status === 401;

  useEffect(() => {
    if (unauthorized) {
      unload({ revalidate: false });
      router.replace("/login");
    }
  }, [router, unauthorized, unload]);

  return unauthorized;
}
