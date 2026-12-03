import type { Metadata } from "next";
import { Suspense } from "react";
import { HomeHero } from "@/features/home/components/home-hero";
import { PopularStyles, PopularStylesPlaceholder } from "@/features/home/components/popular-styles";
import { ShopByLook, ShopByLookPlaceholder } from "@/features/home/components/shop-by-look";
import { getShop } from "@/features/shop/shop-api";
import { homeMetadata } from "@/features/shop/style-metadata";

export async function generateMetadata(): Promise<Metadata> {
    return homeMetadata(await getShop());
}

/**
 * The shop's home page, built one section at a time (docs/plan.md 6f).
 * The hero needs no data; each section below fetches its own and streams in.
 */
export default function HomePage() {
    return (
        <main>
            <HomeHero />
            <Suspense fallback={<ShopByLookPlaceholder />}>
                <ShopByLook />
            </Suspense>
            <Suspense fallback={<PopularStylesPlaceholder />}>
                <PopularStyles />
            </Suspense>
        </main>
    );
}
