import type { Metadata } from "next";
import { ProductEditor } from "@/features/catalogue/components/product-editor";

export const metadata: Metadata = { title: "Product" };

export default async function ProductPage({ params }: PageProps<"/dashboard/products/[id]">) {
    const { id } = await params;
    return <ProductEditor productId={id} />;
}
