import type { z } from "zod";
import type { ownedAsset, uploadTicket } from "./api/schemas/asset";
import type { category, product, productContent, productDetail } from "./api/schemas/product";

export type Category = z.infer<typeof category>;
export type ProductContent = z.infer<typeof productContent>;
export type SellerProduct = z.infer<typeof product>;
export type ProductDetail = z.infer<typeof productDetail>;
export type OwnedAsset = z.infer<typeof ownedAsset>;
export type UploadTicket = z.infer<typeof uploadTicket>;
