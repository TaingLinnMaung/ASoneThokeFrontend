import { productFormats } from "@/app/lib/seller-workspace-rules";
import useSWR from "swr";
import { uploadRules } from "@/app/lib/api/schemas/asset";
import { workspaceData, workspaceUrl } from "@/app/lib/seller-workspace-api";
import { useSignInRedirect } from "./use-sign-in-redirect";

export function useUploadRules(scope: "product" | "standalone") {
  const { data, error, mutate } = useSWR(
    workspaceUrl("upload-rules"),
    (url) => workspaceData(url, uploadRules),
    { shouldRetryOnError: false },
  );
  useSignInRedirect(error);
  const formats = data && scope === "product" ? productFormats(data.product) : data?.[scope];
  return { formats, error, retry: () => void mutate() };
}
