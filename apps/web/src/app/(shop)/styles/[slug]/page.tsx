import type { Metadata } from "next";
import { Showroom } from "@/features/shop/components/showroom";
import { getShop, getStyle, listStyles } from "@/features/shop/shop-api";
import { parseFilter } from "@/features/shop/style-filter";
import { styleMetadata } from "@/features/shop/style-metadata";

type StylePageProps = {
    params: Promise<{ slug: string }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: StylePageProps): Promise<Metadata> {
    const { slug } = await params;
    const [style, shop] = await Promise.all([getStyle(slug), getShop()]);
    return styleMetadata(style, shop);
}

/** One style, opened from the grid or a shared link; swipes move through its list. */
export default async function StylePage({ params, searchParams }: StylePageProps) {
    const { slug } = await params;
    const filter = parseFilter(await searchParams);
    const [style, styles] = await Promise.all([getStyle(slug), listStyles(filter)]);
    return <Showroom start={{ filter, styles, style }} />;
}
