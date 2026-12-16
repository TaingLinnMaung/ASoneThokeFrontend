import { expect, it } from "vitest";
import { adminSeller, adminUser, overview } from "@/app/lib/api/schemas/admin";
import { ownedAsset, uploadTicket } from "@/app/lib/api/schemas/asset";
import { user } from "@/app/lib/api/schemas/auth";
import { resource, signedLink } from "@/app/lib/api/schemas/common";
import { category, product, productContent, productDetail } from "@/app/lib/api/schemas/product";
import { sellerProfile } from "@/app/lib/api/schemas/seller";
import { account, ticket, timestamp } from "../setup/records";

const admin = { ...account, status: "active", created_at: timestamp, role: "admin" };
const seller = { id: 1, shop_name: "Store", description: "Books", status: "active" };
const categoryRecord = { id: 1, code: "book", name: "Books" };
const listing = {
  id: 1, title: "Test", slug: "test", description: null, price_mmk: 0,
  status: "draft", blocked_at: null, category: categoryRecord,
};
const attachment = {
  id: 1, title: "Chapter", kind: "file", mime_type: "application/pdf", size_bytes: 14,
  sort_order: 0, is_preview: false, status: "ready",
};

it.each([{ id: -1 }, { id: 1.5 }, { email: null }, { role: "seller" }, { name: [] }])(
  "rejects an invalid account field %j", change => {
    expect(user.safeParse({ ...account, ...change }).success).toBe(false);
  },
);

it("requires a valid admin date and nested applicant", () => {
  expect(adminUser.safeParse({ ...admin, created_at: "unknown" }).success).toBe(false);
  expect(adminSeller.safeParse({ ...seller, created_at: timestamp }).success).toBe(false);
  expect(adminSeller.safeParse({ ...seller, created_at: timestamp, user: admin }).success).toBe(true);
});

it("validates count types on the overview", () => {
  const stats = { user: admin, users_count: 1, active_sellers_count: 0, pending_sellers_count: 0, suspended_users_count: 0 };
  expect(overview.safeParse(stats).success).toBe(true);
  expect(overview.safeParse({ ...stats, users_count: "1" }).success).toBe(false);
});

it.each(["pending", "active", "reject", "suspend"])("accepts Laravel seller status %s", status => {
  expect(sellerProfile.safeParse({ ...seller, status }).success).toBe(true);
});

it("distinguishes seller and account statuses", () => {
  expect(sellerProfile.safeParse({ ...seller, status: "suspended" }).success).toBe(false);
});

it("accepts a wrapped category collection", () => {
  expect(resource(category.array()).parse({ data: [categoryRecord] }).data).toEqual([categoryRecord]);
});

it("requires content in detail responses while allowing nullable fields and summary records", () => {
  expect(product.safeParse(listing).success).toBe(true);
  expect(productDetail.safeParse(listing).success).toBe(false);
  expect(productDetail.safeParse({ ...listing, assets: [attachment] }).success).toBe(true);
});

it.each([{ price_mmk: 2.5 }, { category: null }, { status: "pending" }, { blocked_at: "" }])(
  "rejects a malformed product %j", change => {
    expect(product.safeParse({ ...listing, ...change }).success).toBe(false);
  },
);

it.each([{ id: ticket.data.id }, { kind: "pdf" }, { is_preview: 0 }, { size_bytes: -1 }])(
  "rejects malformed product attachment %j", change => {
    expect(productContent.safeParse({ ...attachment, ...change }).success).toBe(false);
  },
);

it.each([{ id: 1 }, { id: "invalid" }, { status: "failed" }, { expected_size_bytes: 0 }])(
  "rejects malformed standalone asset %j", change => {
    expect(ownedAsset.safeParse({ ...ticket.data, ...change }).success).toBe(false);
  },
);

it.each([
  { url: "javascript:void(0)" }, { url: "/relative" }, { expires_at: "unknown" },
  { headers: { Authorization: "unexpected" } }, { headers: { "Content-Type": 42 } }, { headers: null },
])("rejects an invalid upload instruction %#", change => {
  expect(uploadTicket.safeParse({ ...ticket, upload: { ...ticket.upload, ...change } }).success).toBe(false);
});

it("supports numeric access links and wrapped UUID access links", () => {
  const link = { url: "https://example.test/download?signature=abc", expires_at: "2026-12-16T08:00:00+00:00" };
  expect(signedLink.parse(link)).toEqual(link);
  expect(resource(signedLink).parse({ data: link }).data).toEqual(link);
  expect(signedLink.safeParse({ url: link.url }).success).toBe(false);
});
