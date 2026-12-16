import { z } from "zod";
import { count, signedLink, timestamp } from "./common";

export const ownedAsset = z.object({
  id: z.uuid(),
  original_name: z.string().min(1),
  mime_type: z.string().min(1),
  type: z.enum(["image", "pdf", "text", "audio", "video", "archive"]),
  status: z.enum(["pending", "validating", "ready", "expired", "rejected", "deleting", "deleted"]),
  size_bytes: count.nullable(),
  expected_size_bytes: z.int().positive(),
  failure_reason: z.string().nullable(),
  upload_expires_at: timestamp,
  created_at: timestamp,
});

export const uploadTicket = z.object({
  data: ownedAsset.extend({ status: z.literal("pending") }),
  upload: signedLink.extend({
    headers: z.record(
      z
        .string()
        .regex(/^[a-zA-Z0-9-]+$/)
        .refine((name) => !/^(authorization|cookie)$/i.test(name)),
      z.string().regex(/^[^\r\n]*$/),
    ),
  }),
});

const formats = z
  .record(
    z.string().regex(/^[a-z]+\/[a-z0-9.+-]+$/),
    z.object({
      type: ownedAsset.shape.type,
      max_bytes: z.int().positive(),
      extensions: z.array(z.string().regex(/^[a-z0-9]+$/)).min(1),
    }),
  )
  .refine((value) => {
    const extensions = Object.values(value).flatMap((format) => format.extensions);
    return extensions.length > 0 && new Set(extensions).size === extensions.length;
  });
export const uploadRules = z.object({ product: formats, standalone: formats });
export const productLink = signedLink.extend({ download_url: signedLink.shape.url.optional() });
