import type { Metadata } from "next";
import { OrderView } from "@/features/orders/components/order-view";

export const metadata: Metadata = { title: "Order" };

export default async function OrderPage({ params }: PageProps<"/dashboard/orders/[id]">) {
    const { id } = await params;
    return <OrderView orderId={id} />;
}
