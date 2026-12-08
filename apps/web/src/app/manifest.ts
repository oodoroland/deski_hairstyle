import type { MetadataRoute } from "next";

/** Home screen install: name, colours and the larger icons (public/icons). */
export default function manifest(): MetadataRoute.Manifest {
    return {
        name: "Deski Hairstyle",
        short_name: "Deski",
        start_url: "/",
        display: "standalone",
        background_color: "#ffffff",
        theme_color: "#7b1e3a",
        icons: [
            { src: "/icons/android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
            { src: "/icons/android-chrome-512x512.png", sizes: "512x512", type: "image/png" },
        ],
    };
}
