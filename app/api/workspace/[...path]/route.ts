import { checkOrigin, json, laravel, mutationBody, relay, sessionToken } from "@/app/lib/laravel";
import { allowedSellerRoute, multipartLimit } from "@/app/lib/seller-workspace-rules";

async function handle(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const path = (await context.params).path.join("/");
  if (!allowedSellerRoute(request.method, path)) return json({ message: "Not found." }, 404);
  const token = await sessionToken();
  if (!token) return json({ message: "Unauthenticated." }, 401);
  if (request.method !== "GET") {
    const rejected = checkOrigin(request);
    if (rejected) return rejected;
  }
  let upstream: Response;
  if (request.method === "POST" && /^seller\/products\/\d+\/assets$/.test(path)) {
    const contentType = request.headers.get("content-type") ?? "";
    if (!contentType.startsWith("multipart/form-data;")) return json({ message: "Expected a file upload." }, 415);
    const maxBytes = multipartLimit;
    if (Number(request.headers.get("content-length")) > maxBytes) return json({ message: "Upload is too large." }, 413);
    let bytes = 0;
    const body = request.body?.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) { bytes += chunk.byteLength; if (bytes > maxBytes) throw new Error("Upload too large"); controller.enqueue(chunk); },
    }));
    try {
      const init: RequestInit & { duplex: "half" } = {
        method: "POST", headers: { Accept: "application/json", Authorization: `Bearer ${token}`, "Content-Type": contentType },
        body, duplex: "half", cache: "no-store", redirect: "error", signal: AbortSignal.any([request.signal, AbortSignal.timeout(600_000)]),
      };
      upstream = await fetch(`${(process.env.LARAVEL_API_URL ?? "http://127.0.0.1:8000/api").replace(/\/$/, "")}/${path}`, init);
    } catch {
      return json({ message: bytes > maxBytes ? "Upload is too large." : "The upload could not reach the seller service. Please try again." }, bytes > maxBytes ? 413 : 502);
    }
  } else {
    const page = new URL(request.url).searchParams.get("page");
    const query = request.method === "GET" && page && /^[1-9]\d{0,5}$/.test(page) ? `?page=${page}` : "";
    const body = ["POST", "PATCH"].includes(request.method) ? await mutationBody(request) : undefined;
    if (body instanceof Response) return body;
    const timeoutMs = request.method === "POST" && /^assets\/[^/]+\/complete$/.test(path) ? 120_000 : 10_000;
    upstream = await laravel(`/${path}${query}`, { method: request.method, token, body, timeoutMs });
  }
  if (upstream.status === 204) return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  if (upstream.status >= 500) return json({ message: "The seller service is temporarily unavailable. Please try again." }, upstream.status === 503 ? 503 : 502);
  return relay(upstream);
}
export { handle as GET, handle as POST, handle as PATCH, handle as DELETE };
