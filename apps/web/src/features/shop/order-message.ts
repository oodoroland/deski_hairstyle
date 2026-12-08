import { formatNaira } from "@/lib/money";

export type MessageLine = {
    name: string;
    /** "Length: 24\"", or "Standard" for a product sold in one version. */
    label: string;
    quantity: number;
    priceKobo: number;
    url: string;
};

const describe = (line: Pick<MessageLine, "name" | "label">) =>
    line.label === "Standard" ? line.name : `${line.name}, ${line.label}`;

/** The order as a WhatsApp message to the shop, ready to send. */
export function orderMessage(shopName: string, lines: MessageLine[]): string {
    const total = lines.reduce((sum, line) => sum + line.priceKobo * line.quantity, 0);
    const items = lines.map(
        (line) =>
            `${line.quantity} x ${describe(line)} (${formatNaira(line.priceKobo * line.quantity)})\n${line.url}`,
    );
    return [`Hi ${shopName}, I'd like to order:`, ...items, `Total: ${formatNaira(total)}`].join(
        "\n\n",
    );
}

/** A question about one style, with its link so the shop knows which. */
export function questionMessage(styleName: string, url: string): string {
    return `Hi, I have a question about ${styleName}.\n${url}`;
}

/** For a shopper who has not picked yet: help choosing. */
export function adviceMessage(): string {
    return "Hi, I'm not sure which hair suits me. Can you help me choose?";
}

/** From the home page questions: anything else before buying. */
export function beforeBuyingMessage(): string {
    return "Hi, I have a question before I buy.";
}

/** From the saved list: the styles a shopper is weighing up, with their links. */
export function savedMessage(shopName: string, saved: { name: string; url: string }[]): string {
    const items = saved.map((style) => `${style.name}\n${style.url}`);
    return [
        `Hi ${shopName}, I'm interested in these styles:`,
        ...items,
        "Can you help me choose?",
    ].join("\n\n");
}

/** wa.me wants the number without the plus. */
export function whatsAppLink(phoneE164: string, text: string): string {
    return `https://wa.me/${phoneE164.replace(/^\+/, "")}?text=${encodeURIComponent(text)}`;
}
