import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Shop } from "@/features/shop/shop-schemas";
import { faqQuestions } from "./faq-questions";

const shop: Shop = {
    name: "Deski Hairstyle",
    tagline: "",
    whatsappPhone: null,
    contactPhone: "",
    instagramHandle: "",
    tiktokHandle: "",
    logoUrl: null,
    trustItems: [],
    categories: [],
    looks: [],
    styleCount: 0,
};

const answerOf = (questions: ReturnType<typeof faqQuestions>, id: string) =>
    questions.find((item) => item.id === id)?.answer;

describe("faqQuestions", () => {
    it("makes no delivery or returns promise the shop has not set", () => {
        const questions = faqQuestions(shop, false);
        expect(questions.map((item) => item.id)).not.toContain("returns");
        expect(answerOf(questions, "delivery")).toMatch(/^It depends on where you are\./);
        render(
            <>
                {questions.map((item) => (
                    <div key={item.id}>{item.answer}</div>
                ))}
            </>,
        );
        expect(screen.queryByRole("link")).not.toBeInTheDocument();
    });

    it("answers with the shop's own promises and links what exists", () => {
        const questions = faqQuestions(
            {
                ...shop,
                looks: [{ slug: "glueless", imageUrl: null }],
                trustItems: [
                    { icon: "TRUCK", title: "Fast delivery", text: "Lagos in 24 hours" },
                    { icon: "RETURN", title: "Easy exchange", text: "" },
                ],
            },
            true,
        );
        expect(answerOf(questions, "delivery")).toMatch(/^Lagos in 24 hours\. Tell us/);
        expect(answerOf(questions, "returns")).toMatch(/^Easy exchange\. Message/);
        render(
            <>
                {questions.map((item) => (
                    <div key={item.id}>{item.answer}</div>
                ))}
            </>,
        );
        expect(screen.getByRole("link", { name: "glueless styles" })).toHaveAttribute(
            "href",
            "/styles?look=glueless",
        );
        expect(screen.getByRole("link", { name: /see our customers/ })).toHaveAttribute(
            "href",
            "/reviews",
        );
    });
});
