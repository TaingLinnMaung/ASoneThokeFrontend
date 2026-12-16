import type { UploadTicket } from "@/app/lib/seller-workspace-types";

export const account = { id: 7, name: "Buyer", email: "buyer@example.test", role: "user" };
export const timestamp = "2026-12-16T08:00:00Z";
export const ticket: UploadTicket = {
  data: {
    id: "550e8400-e29b-41d4-a716-446655440000", status: "pending", original_name: "hello.txt",
    mime_type: "text/plain", type: "text", expected_size_bytes: 5, size_bytes: null,
    failure_reason: null, created_at: timestamp, upload_expires_at: "2099-01-01T00:00:00Z",
  },
  upload: { url: "https://storage.test/file", headers: { "Content-Type": "text/plain" }, expires_at: "2099-01-01T00:00:00Z" },
};
