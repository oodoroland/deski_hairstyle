import { readdir, readFile } from "node:fs/promises";
import { extname, join, resolve } from "node:path";
import { env } from "../lib/env.js";
import { prisma } from "../lib/prisma.js";
import { uploadSignature, type UploadPurpose } from "../modules/media/media-service.js";
import { attachMedia, deleteMedia } from "../modules/media/product-media-service.js";
import { MAX_MEDIA_PER_PRODUCT } from "../modules/media/product-media-schemas.js";
import { CliError, runCli } from "./owner-cli.js";

/**
 * Demo data only. Gives products without photos or videos the files in
 * <folder>/<product-slug>/ (in name order, at most five), uploaded the way
 * the dashboard does it: signed for the product folder, then attached
 * through attachMedia, so Cloudinary's answer is checked and the limits hold.
 * A product that already has media is left alone, unless --replace is given:
 * then its media is removed first (only products with a folder are touched).
 *
 * Usage: pnpm --filter api media:demo [--replace] [folder]   (default: apps/api/demo-media)
 */
const KINDS: Record<string, { kind: "IMAGE" | "VIDEO"; purpose: UploadPurpose; type: string }> = {
    ".jpg": { kind: "IMAGE", purpose: "productImage", type: "image/jpeg" },
    ".jpeg": { kind: "IMAGE", purpose: "productImage", type: "image/jpeg" },
    ".png": { kind: "IMAGE", purpose: "productImage", type: "image/png" },
    ".webp": { kind: "IMAGE", purpose: "productImage", type: "image/webp" },
    ".mp4": { kind: "VIDEO", purpose: "productVideo", type: "video/mp4" },
};

type CloudinaryAnswer = { public_id: string; version: number; signature: string };

async function upload(path: string, purpose: UploadPurpose, type: string) {
    const { uploadUrl, params } = await uploadSignature(purpose);
    const form = new FormData();
    for (const [key, value] of Object.entries(params)) form.append(key, String(value));
    form.append("file", new Blob([await readFile(path)], { type }));
    const response = await fetch(uploadUrl, { method: "POST", body: form });
    if (!response.ok) {
        throw new CliError(`Cloudinary refused ${path} (${response.status}).`);
    }
    const answer = (await response.json()) as CloudinaryAnswer;
    return { publicId: answer.public_id, version: answer.version, signature: answer.signature };
}

runCli(async () => {
    if (env.NODE_ENV === "production") throw new CliError("Demo media is not for production.");
    const args = process.argv.slice(2);
    const replace = args.includes("--replace");
    const folder = resolve(args.find((arg) => !arg.startsWith("--")) ?? "demo-media");
    const slugs = (await readdir(folder, { withFileTypes: true }))
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name);
    if (!slugs.length) throw new CliError(`No product folders in ${folder}.`);

    const report: string[] = [];
    for (const slug of slugs) {
        const product = await prisma.product.findUnique({
            where: { slug },
            select: { id: true, media: { select: { id: true } } },
        });
        if (!product) {
            report.push(`${slug}: no product with this slug, skipped`);
            continue;
        }
        if (product.media.length > 0 && !replace) {
            report.push(`${slug}: already has media, skipped (use --replace)`);
            continue;
        }
        for (const media of product.media) await deleteMedia(product.id, media.id);
        const files = (await readdir(join(folder, slug)))
            .filter((name) => KINDS[extname(name).toLowerCase()])
            .sort()
            .slice(0, MAX_MEDIA_PER_PRODUCT);
        for (const name of files) {
            const { kind, purpose, type } = KINDS[extname(name).toLowerCase()]!;
            const uploaded = await upload(join(folder, slug, name), purpose, type);
            await attachMedia(product.id, { ...uploaded, kind });
        }
        report.push(`${slug}: ${files.length} attached`);
    }
    await prisma.$disconnect();
    return report.join("\n");
});
