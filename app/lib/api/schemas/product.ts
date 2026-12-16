import { z } from "zod";
import { count, id, timestamp } from "./common";

export const category = z.object({ id, name: z.string(), code: z.string() });
export const productContent = z.object({
  id, title: z.string(), kind: z.enum(["video", "file"]),
  mime_type: z.string().min(1), size_bytes: count, sort_order: count,
  is_preview: z.boolean(), status: z.enum(["pending", "ready", "failed"]),
});
export const product = z.object({
  id, title: z.string(), slug: z.string(), description: z.string().nullable(),
  price_mmk: count, status: z.enum(["draft", "published", "archived"]),
  blocked_at: timestamp.nullable(), category, assets: productContent.array().optional(),
});
export const productDetail = product.extend({ assets: productContent.array() });
