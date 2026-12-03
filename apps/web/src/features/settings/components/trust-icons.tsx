import {
    BadgeCheck,
    Clock,
    MessageCircle,
    RefreshCcw,
    ShieldCheck,
    Truck,
    type LucideIcon,
} from "lucide-react";
import type { TrustIcon } from "../settings-schemas";

export const TRUST_ICON_COMPONENTS: Record<TrustIcon, LucideIcon> = {
    TRUCK: Truck,
    SHIELD: ShieldCheck,
    RETURN: RefreshCcw,
    CLOCK: Clock,
    CHAT: MessageCircle,
    BADGE: BadgeCheck,
};

export const TRUST_ICON_LABELS: Record<TrustIcon, string> = {
    TRUCK: "Delivery",
    SHIELD: "Secure",
    RETURN: "Returns",
    CLOCK: "Time",
    CHAT: "Support",
    BADGE: "Quality",
};
