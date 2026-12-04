"use client";

import { useState } from "react";
import { uploadFile, type UploadPurpose, type UploadResult } from "@/lib/cloudinary-upload";
import { errorMessage } from "@/lib/api-error";
import {
    IMAGE_TYPES,
    MAX_IMAGE_MB,
    MAX_VIDEO_MB,
    MAX_VIDEO_SECONDS,
    VIDEO_TYPES,
} from "./media-schemas";

export type Upload = { id: string; name: string; kind: "IMAGE" | "VIDEO"; percent: number };
export type Uploaded = {
    kind: "IMAGE" | "VIDEO";
    upload: UploadResult;
    /** A local preview for the add-product form: an object URL, or a data URL frame for videos. */
    previewUrl: string;
    durationSec: number | null;
};

/** Some formats never report back in some browsers; never wait longer than this. */
const READ_TIMEOUT_MS = 4000;

function withTimeout<T>(promise: Promise<T>, fallback: T): Promise<T> {
    return Promise.race([
        promise,
        new Promise<T>((resolve) => setTimeout(() => resolve(fallback), READ_TIMEOUT_MS)),
    ]);
}

/**
 * Reads a video's length from the file itself, before uploading anything.
 * Null when the browser cannot tell (the API checks again with Cloudinary).
 */
function videoDuration(file: File): Promise<number | null> {
    return withTimeout(
        readDuration(file).catch(() => null),
        null,
    );
}

function readDuration(file: File): Promise<number | null> {
    return new Promise((resolve, reject) => {
        const video = document.createElement("video");
        const url = URL.createObjectURL(file);
        video.preload = "metadata";
        video.onloadedmetadata = () => {
            URL.revokeObjectURL(url);
            resolve(Number.isFinite(video.duration) ? video.duration : null);
        };
        video.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error("This video could not be read. Try an MP4 file."));
        };
        video.src = url;
    });
}

/** A still frame of a video, for previews before Cloudinary has made one ("" if none). */
function videoPreview(file: File): Promise<string> {
    return withTimeout(readFrame(file), "");
}

function readFrame(file: File): Promise<string> {
    return new Promise((resolve) => {
        const video = document.createElement("video");
        const url = URL.createObjectURL(file);
        video.muted = true;
        video.preload = "auto";
        video.onloadeddata = () => {
            video.currentTime = Math.min(0.5, video.duration / 2);
        };
        video.onseeked = () => {
            const canvas = document.createElement("canvas");
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            canvas.getContext("2d")?.drawImage(video, 0, 0);
            URL.revokeObjectURL(url);
            resolve(canvas.toDataURL("image/jpeg", 0.8));
        };
        video.onerror = () => {
            URL.revokeObjectURL(url);
            resolve("");
        };
        video.src = url;
    });
}

/** Why a file cannot be added, or null. Checked before any upload starts. */
async function problemWith(file: File): Promise<string | null> {
    const isVideo = VIDEO_TYPES.includes(file.type);
    if (!isVideo && !IMAGE_TYPES.includes(file.type)) {
        return `${file.name}: use a JPG, PNG or WebP photo, or an MP4, MOV or WebM video.`;
    }
    const maxMb = isVideo ? MAX_VIDEO_MB : MAX_IMAGE_MB;
    if (file.size > maxMb * 1024 * 1024) return `${file.name}: files can be up to ${maxMb} MB.`;
    if (isVideo) {
        const seconds = await videoDuration(file);
        if (seconds !== null && seconds > MAX_VIDEO_SECONDS + 0.5) {
            return `${file.name}: videos can be up to ${MAX_VIDEO_SECONDS} seconds; this one is ${Math.round(seconds)} seconds.`;
        }
    }
    return null;
}

type UploadOptions = {
    /** Where the files go: product media unless said otherwise. */
    purposes?: { image: UploadPurpose; video: UploadPurpose };
    /** Shown when there is no room left at all. */
    fullMessage?: string;
    /** Where upload signatures come from: the owner's endpoint unless said otherwise. */
    signaturePath?: string;
};

const PRODUCT_PURPOSES = { image: "productImage", video: "productVideo" } as const;

/**
 * Uploads chosen files straight to Cloudinary, one after another, with
 * progress per file. `room` is how many more the product (or review) can take;
 * extra files are refused with a message. Each finished file is handed to `onUploaded`.
 */
export function useMediaUploads(
    room: number,
    onUploaded: (file: Uploaded) => Promise<void> | void,
    {
        purposes = PRODUCT_PURPOSES,
        fullMessage = "This product already has 5 photos and videos. Remove one first.",
        signaturePath,
    }: UploadOptions = {},
) {
    const [uploads, setUploads] = useState<Upload[]>([]);
    const [errors, setErrors] = useState<string[]>([]);

    async function add(files: File[]) {
        const problems: string[] = [];
        if (files.length > room) {
            problems.push(
                room === 0
                    ? fullMessage
                    : `Only ${room} more can be added; the rest were left out.`,
            );
        }
        const accepted: File[] = [];
        for (const file of files.slice(0, Math.max(room, 0))) {
            const problem = await problemWith(file);
            if (problem) problems.push(problem);
            else accepted.push(file);
        }
        setErrors(problems);

        const queued = accepted.map((file) => ({
            file,
            id: crypto.randomUUID(),
            kind: (VIDEO_TYPES.includes(file.type) ? "VIDEO" : "IMAGE") as Upload["kind"],
        }));
        setUploads((current) => [
            ...current,
            ...queued.map(({ id, file, kind }) => ({ id, name: file.name, kind, percent: 0 })),
        ]);
        for (const { id, file, kind } of queued) {
            const progress = (percent: number) =>
                setUploads((current) => current.map((u) => (u.id === id ? { ...u, percent } : u)));
            try {
                const purpose = kind === "VIDEO" ? purposes.video : purposes.image;
                const upload = await uploadFile(file, purpose, progress, signaturePath);
                const isVideo = kind === "VIDEO";
                const durationSec = isVideo ? await videoDuration(file) : null;
                const previewUrl = isVideo ? await videoPreview(file) : URL.createObjectURL(file);
                await onUploaded({ kind, upload, previewUrl, durationSec });
            } catch (caught) {
                setErrors((current) => [...current, `${file.name}: ${errorMessage(caught)}`]);
            } finally {
                setUploads((current) => current.filter((u) => u.id !== id));
            }
        }
    }

    return { uploads, errors, add, clearErrors: () => setErrors([]) };
}
