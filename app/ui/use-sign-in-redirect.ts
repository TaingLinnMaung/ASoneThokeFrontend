"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ApiRequestError } from "@/app/lib/client-api";

export function useSignInRedirect(error: unknown) {
  const router = useRouter();
  const unauthorized = error instanceof ApiRequestError && error.status === 401;

  useEffect(() => {
    if (unauthorized) router.replace("/login");
  }, [router, unauthorized]);

  return unauthorized;
}
