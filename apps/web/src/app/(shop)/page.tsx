import type { Metadata } from "next";
import { Suspense } from "react";
import { CustomerReviews } from "@/features/home/components/customer-reviews";
import { HelpBanner, HelpBannerPlaceholder } from "@/features/home/components/help-banner";
import { HomeFaq } from "@/features/home/components/home-faq";
import { HomeHero } from "@/features/home/components/home-hero";
import { PopularStyles, PopularStylesPlaceholder } from "@/features/home/components/popular-styles";
import {
    ShopByCategory,
    ShopByCategoryPlaceholder,
} from "@/features/home/components/shop-by-category";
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

            <Suspense fallback={<HelpBannerPlaceholder />}>
                <HelpBanner />
            </Suspense>
            <Suspense fallback={<ShopByCategoryPlaceholder />}>
                <ShopByCategory />
            </Suspense>

            <Suspense fallback={null}>
                <CustomerReviews />
            </Suspense>
            <Suspense fallback={null}>
                <HomeFaq />
            </Suspense>
        </main>
    );
}
