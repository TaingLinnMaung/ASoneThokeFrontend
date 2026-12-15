"use client";

import type { ReactNode } from "react";
import { SWRConfig } from "swr";

const config = {
  provider: () => new Map(),
  shouldRetryOnError: false,
};

export function SignedInCache({ children }: { children: ReactNode }) {
  // Keep this in the root layout, above route Activity boundaries: hiding a
  // route tears down SWR's provider effects while preserving its cache ref.
  return <SWRConfig value={config}>{children}</SWRConfig>;
}
