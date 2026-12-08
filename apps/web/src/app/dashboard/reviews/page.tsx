import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { ReviewList } from "@/features/reviews/components/review-list";

export const metadata: Metadata = { title: "Reviews" };

export default function ReviewsPage() {
    return (
        <section>
            <PageHeader
                title="Reviews"
                description="What customers say, with their photos and videos. Approved reviews show on your website."
            />
            <ReviewList />
        </section>
    );
}
