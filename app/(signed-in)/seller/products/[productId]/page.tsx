import { SellerSession } from "@/app/ui/seller-shell";
import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SellerProductEditor } from "@/app/ui/seller-product-editor";
import { SellerLoading } from "@/app/ui/seller-shared";
export const metadata: Metadata = { title: "Manage product" };
async function Product({ params }: { params: Promise<{ productId: string }> }) { const { productId } = await params; if (!/^[1-9]\d*$/.test(productId)) notFound(); return <SellerProductEditor productId={productId} />; }
export default function Page({ params }: { params: Promise<{ productId: string }> }) { return <SellerSession><Suspense fallback={<SellerLoading />}><Product params={params} /></Suspense></SellerSession>; }
