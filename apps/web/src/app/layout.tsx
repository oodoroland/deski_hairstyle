import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Instrument_Sans, Newsreader } from "next/font/google";
import "./globals.css";

// Both are variable fonts: one file per family covers every weight.
const instrumentSans = Instrument_Sans({
    subsets: ["latin"],
    variable: "--font-instrument-sans",
    display: "swap",
});
const newsreader = Newsreader({
    subsets: ["latin"],
    variable: "--font-newsreader",
    display: "swap",
});

export const metadata: Metadata = {
    title: { default: "Deski Hairstyle", template: "%s · Deski Hairstyle" },
};

export const viewport: Viewport = {
    themeColor: "#d0105a",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
    return (
        <html lang="en" className={`${instrumentSans.variable} ${newsreader.variable}`}>
            <body>{children}</body>
        </html>
    );
}
