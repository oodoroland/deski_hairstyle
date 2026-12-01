import type { ComponentType } from "react";
import { CircleHelp, Phone, Store } from "lucide-react";
import { InstagramIcon, TikTokIcon, WhatsAppIcon } from "@/components/ui/brand-icons";
import type { OrderSource } from "./order-schemas";

type SourceIcon = ComponentType<{ size?: number; className?: string }>;

/** An icon per source, so the channel is recognisable at a glance. Social channels use their own logos. */
export const SOURCE_ICONS: Record<OrderSource, SourceIcon> = {
    WHATSAPP: WhatsAppIcon,
    INSTAGRAM: InstagramIcon,
    TIKTOK: TikTokIcon,
    PHONE: Phone,
    WALK_IN: Store,
    OTHER: CircleHelp,
};

/** "1 item" or "3 items". */
export function itemCount(n: number): string {
    return `${n} ${n === 1 ? "item" : "items"}`;
}

/** The values of a variant label ("Length: 24\" · Texture: Straight") for a compact pill. */
export function labelValues(variantLabel: string): string[] {
    return variantLabel.split(" · ").map((part) => part.replace(/^[^:]+:\s*/, ""));
}
