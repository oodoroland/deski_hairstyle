import type { Metadata } from "next";
import { StyleGrid } from "@/features/shop/components/style-grid";
import { getShop, listStyles } from "@/features/shop/shop-api";
import { parseFilter } from "@/features/shop/style-filter";
import { stylesMetadata } from "@/features/shop/style-metadata";

type StylesPageProps = {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ searchParams }: StylesPageProps): Promise<Metadata> {
    const filter = parseFilter(await searchParams);
    const [styles, shop] = await Promise.all([listStyles(filter), getShop()]);
    return stylesMetadata(shop, styles[0] ?? null);
}

/** Every style in the chosen list, as a grid with the filters. */
export default async function StylesPage({ searchParams }: StylesPageProps) {
    const filter = parseFilter(await searchParams);
    return <StyleGrid filter={filter} styles={await listStyles(filter)} />;
}
