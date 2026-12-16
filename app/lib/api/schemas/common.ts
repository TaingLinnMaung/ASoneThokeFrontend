import { z } from "zod";

export const id = z.int().positive();
export const count = z.int().nonnegative();
export const timestamp = z.iso.datetime({ offset: true });
export const empty = z.undefined();
export const resource = <T extends z.ZodType>(item: T) => z.object({ data: item });
export const pagination = z.object({
  current_page: id, last_page: id, total: count, from: id.nullable(), to: id.nullable(),
});
export const pageOf = <T extends z.ZodType>(item: T) =>
  z.object({ data: z.array(item), meta: pagination });

export const signedLink = z.object({
  url: z.url({ protocol: /^https?$/ }),
  expires_at: timestamp,
});
