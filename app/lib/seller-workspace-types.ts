export type Category = { id: number; name: string; code: string };
export type ProductContent = { id: number; title: string; kind: "video" | "file"; mime_type: string; size_bytes: number; sort_order: number; is_preview: boolean; status: "pending" | "ready" | "failed" };
export type SellerProduct = { id: number; title: string; slug: string; description: string | null; price_mmk: number; status: "draft" | "published" | "archived"; blocked_at: string | null; category: Category; assets?: ProductContent[] };
export type OwnedAsset = { id: string; original_name: string; mime_type: string; type: string; status: "pending" | "validating" | "ready" | "expired" | "rejected" | "deleting" | "deleted"; size_bytes: number | null; expected_size_bytes: number; failure_reason: string | null; upload_expires_at: string; created_at: string };
export type UploadTicket = { data: OwnedAsset; upload: { url: string; headers: Record<string, string>; expires_at: string } };
