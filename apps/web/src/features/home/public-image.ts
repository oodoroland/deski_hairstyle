import { existsSync } from "node:fs";
import path from "node:path";

/**
 * A picture the owner dropped into public/home/<folder>/ as <name>.webp, .jpg
 * or .png: its public path, or null when there is none. Server only; checked
 * per render, so a new picture shows without a rebuild.
 */
export function publicImage(folder: string, name: string): string | null {
    const dir = path.join(process.cwd(), "public", "home", folder);
    const file = ["webp", "jpg", "png"]
        .map((ext) => `${name}.${ext}`)
        .find((candidate) => existsSync(path.join(dir, candidate)));
    return file ? `/home/${folder}/${file}` : null;
}
