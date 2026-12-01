import type { Metadata } from "next";
import { CustomerView } from "@/features/orders/components/customer-view";

export const metadata: Metadata = { title: "Customer" };

export default async function CustomerPage({
    params,
    searchParams,
}: PageProps<"/dashboard/customers/[id]">) {
    const { id } = await params;
    // "Edit" in the customer list opens the page with the form already open.
    const { edit } = await searchParams;
    return <CustomerView customerId={id} startEditing={edit === "1"} />;
}
