import { ApiRequestError, jsonMutation } from "@/app/lib/client-api";
import type { Paginated } from "@/app/lib/admin-types";
export const workspaceUrl = (path: string) => `/api/workspace/${path}`;
export async function workspaceRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { cache: "no-store", ...init });
  const body = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) throw new ApiRequestError(response.status, body ?? {});
  if (response.status !== 204 && body === null) throw new ApiRequestError(502, {});
  return body as T;
}
export const workspaceList = <T,>(url: string) => workspaceRequest<Paginated<T>>(url);
export async function workspaceData<T>(url: string) { return (await workspaceRequest<{ data: T }>(url)).data; }
export async function workspaceMutation<T>(path: string, method: "POST" | "PATCH" | "DELETE", body: object = {}) {
  return workspaceRequest<T>(workspaceUrl(path), method === "DELETE" ? { method } : jsonMutation(method, body));
}
export function sellerError(error: unknown) {
  if (error instanceof ApiRequestError) return Object.values(error.problem.errors ?? {}).flat().join(" ") || error.problem.message || "The request could not be completed.";
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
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
      if (xhr.status >= 200 && xhr.status < 300) resolve(payload);
      else if (method === "POST") reject(new ApiRequestError(xhr.status, payload ?? { message: "The upload was rejected. Check the file and try again." }));
      else reject(new Error("Storage rejected the upload. Try again or choose the file again for a new upload link."));
    };
    xhr.onerror = () => reject(new Error("The upload could not reach storage. Check your connection and try again."));
    xhr.ontimeout = () => reject(new Error("The upload timed out. Please try again."));
    xhr.onabort = () => reject(new Error(method === "PUT" ? "Upload cancelled. You can retry while the upload link is valid." : "Upload cancelled. Check the content list before trying again."));
    if (signal.aborted) { reject(new Error("Upload cancelled.")); return; }
    xhr.send(body);
  });
}
