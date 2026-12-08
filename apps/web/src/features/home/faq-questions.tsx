import Link from "next/link";
import type { ReactNode } from "react";
import type { Shop } from "@/features/shop/shop-schemas";

export type FaqQuestion = { id: string; question: string; answer: ReactNode };

/** The owner's text as a full sentence: "Lagos in 24 hours" gets its full stop. */
const sentence = (text: string) => (/[.!?]$/.test(text.trim()) ? text.trim() : `${text.trim()}.`);

/**
 * What shoppers ask before spending on hair, most felt first. Facts that are
 * the shop's own (delivery, returns) come from its Settings promises; without
 * one, the answer points to WhatsApp or the question is left out, so nothing
 * here is a policy the owner never made.
 */
export function faqQuestions(shop: Shop, hasReviews: boolean): FaqQuestion[] {
    const delivery = shop.trustItems.find((item) => item.icon === "TRUCK");
    const returns = shop.trustItems.find((item) => item.icon === "RETURN");
    const hasGlueless = shop.looks.some((look) => look.slug === "glueless");

    const questions: (FaqQuestion | false | undefined)[] = [
        {
            id: "photos",
            question: "Will the hair look like the photos?",
            answer: (
                <>
                    Each style has its own photos, and many have a video, so you see the hair as it
                    is. Want a closer look? Ask us on WhatsApp for more photos or a short video
                    before you order.
                    {hasReviews && (
                        <>
                            {" "}
                            You can also <Link href="/reviews">see our customers wearing it</Link>.
                        </>
                    )}
                </>
            ),
        },
        {
            id: "natural",
            question: "Will people be able to tell it's a wig?",
            answer: "Not when it's the right fit. A lace front blends into your hairline, and the right density and parting make it look like it grows from your scalp. Tell us your skin tone and the look you want, and we'll help you choose.",
        },
        {
            id: "first-wig",
            question: "I've never worn a wig. Will I manage?",
            answer: (
                <>
                    Yes, and you don&rsquo;t need a stylist.{" "}
                    {hasGlueless ? (
                        <>
                            Start with our <Link href="/styles?look=glueless">glueless styles</Link>
                        </>
                    ) : (
                        "Start with a glueless style"
                    )}
                    : put it on, adjust the band, and you&rsquo;re ready in minutes. If you get
                    stuck, message us and we&rsquo;ll walk you through it.
                </>
            ),
        },
        {
            id: "suits-me",
            question: "How do I know which style suits me?",
            answer: "Send us a photo of yourself, or tell us your budget and where you'll wear it. A real person will suggest styles that flatter you, with no pressure to buy.",
        },
        {
            id: "last",
            question: "Will it last?",
            answer: "With good care, yes. Wash it gently with a sulphate-free shampoo when it needs it, keep it on a stand or in a satin bag, and go easy on heat. Ask us for care tips for your hair.",
        },
        {
            id: "order",
            question: "How do I order and pay?",
            answer: "Add the hair you love to your bag and tap Send order on WhatsApp. We confirm the price, delivery and payment with you there, and you pay only when everything is clear.",
        },
        {
            id: "delivery",
            question: "How long does delivery take?",
            answer: `${delivery ? sentence(delivery.text || delivery.title) : "It depends on where you are."} Tell us your city on WhatsApp and we'll confirm the date and cost before you pay.`,
        },
        returns && {
            id: "returns",
            question: "What if it isn't right for me?",
            answer: `${sentence(returns.text || returns.title)} Message us first and we'll sort it out together.`,
        },
    ];
    return questions.filter((item): item is FaqQuestion => Boolean(item));
}
