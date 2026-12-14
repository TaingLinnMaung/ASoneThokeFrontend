"use client";

import type { ReactNode } from "react";
import { SWRConfig } from "swr";

const config = {
  provider: () => new Map(),
  shouldRetryOnError: false,
};

export function SignedInCache({ children }: { children: ReactNode }) {
  return <SWRConfig value={config}>{children}</SWRConfig>;
}
