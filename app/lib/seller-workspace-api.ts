import type { z } from "zod";
import { ApiRequestError, jsonMutation } from "./client-api";
import { readProblem } from "./api/errors";
import { request, validated } from "./api/response";
import { resource } from "./api/schemas/common";
import { productContent } from "./api/schemas/product";

export { request as workspaceRequest };
export { listFetcher as workspaceList, requestData as workspaceData } from "./client-api";
export { apiErrorMessage as sellerError } from "./api/errors";
export const workspaceUrl = (path: string) => `/api/workspace/${path}`;

export function workspaceMutation<T>(
  path: string, method: "POST" | "PATCH" | "DELETE", schema: z.ZodType<T>, body: object = {}, signal?: AbortSignal,
) {
  return request(workspaceUrl(path), schema, method === "DELETE" ? { method, signal } : { ...jsonMutation(method, body), signal });
}

export function uploadFile(url: string, method: "PUT" | "POST", body: File | FormData, headers: Record<string, string>, signal: AbortSignal, progress: (value: number) => void): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    xhr.timeout = 600_000;
    for (const [name, value] of Object.entries(headers)) xhr.setRequestHeader(name, value);
    const abort = () => xhr.abort();
    signal.addEventListener("abort", abort, { once: true });
    xhr.upload.onprogress = (event) => { if (event.lengthComputable) progress(Math.round(event.loaded / event.total * 100)); };
    xhr.onloadend = () => signal.removeEventListener("abort", abort);
    xhr.onload = () => {
      let payload = null;
      try { payload = JSON.parse(xhr.responseText); } catch { /* R2 PUT responses have no JSON body. */ }
      if (xhr.status >= 200 && xhr.status < 300) {
        if (method === "PUT") return resolve(undefined);
        try {
          resolve(validated(resource(productContent), payload));
        } catch (error) {
          reject(error);
        }
      }
      else if (method === "POST") reject(new ApiRequestError(xhr.status, xhr.status >= 500 ? {} : readProblem(payload), xhr.getResponseHeader("Retry-After")));
      else if (xhr.status === 403) reject(new ApiRequestError(403, { message: "Upload link unavailable. Retry to request a new link." }));
      else reject(new Error("Storage rejected the upload. Try again or choose the file again for a new upload link."));
    };
    xhr.onerror = () => reject(new Error("The upload could not reach storage. Check your connection and try again."));
    xhr.ontimeout = () => reject(new Error("The upload timed out. Please try again."));
    xhr.onabort = () => reject(new Error(method === "PUT" ? "Upload cancelled. You can retry while the upload link is valid." : "Transfer stopped. The server may have received the file. Check the content list before trying again."));
    if (signal.aborted) { reject(new Error("Upload cancelled.")); return; }
    xhr.send(body);
  });
}
