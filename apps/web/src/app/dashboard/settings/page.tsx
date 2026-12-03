import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { SettingsView } from "@/features/settings/components/settings-view";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
    return (
        <section>
            <PageHeader
                title="Settings"
                description="Your shop's details, the promises on your website, and your watermark."
            />
            <SettingsView />
        </section>
    );
}
