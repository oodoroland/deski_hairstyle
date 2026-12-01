"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";
import { ImagePlus, Trash2, Upload } from "lucide-react";
import styles from "./media-gallery.module.css";

const MAX_IMAGES = 8;

type LocalImage = { id: string; url: string; name: string };

/**
 * UI only until Phase 6: images are previewed in the browser (object URLs) and
 * never uploaded or sent with the product. The first image is the cover;
 * choosing a thumbnail makes it the cover.
 */
export function MediaGallery() {
    const [images, setImages] = useState<LocalImage[]>([]);
    const [isDragging, setIsDragging] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const urlsRef = useRef<string[]>([]);

    // Free every preview when the page is left.
    useEffect(() => () => urlsRef.current.forEach((url) => URL.revokeObjectURL(url)), []);

    function addFiles(files: FileList | null) {
        if (!files) return;
        const room = MAX_IMAGES - images.length;
        const added = Array.from(files)
            .filter((file) => file.type.startsWith("image/"))
            .slice(0, room)
            .map((file) => {
                const url = URL.createObjectURL(file);
                urlsRef.current.push(url);
                return { id: crypto.randomUUID(), url, name: file.name };
            });
        setImages((current) => [...current, ...added]);
    }

    function remove(image: LocalImage) {
        URL.revokeObjectURL(image.url);
        urlsRef.current = urlsRef.current.filter((url) => url !== image.url);
        setImages((current) => current.filter((i) => i.id !== image.id));
    }

    function makeCover(image: LocalImage) {
        setImages((current) => [image, ...current.filter((i) => i.id !== image.id)]);
    }

    function handleDrop(event: DragEvent) {
        event.preventDefault();
        setIsDragging(false);
        addFiles(event.dataTransfer.files);
    }

    const dropProps = {
        onDragOver: (event: DragEvent) => {
            event.preventDefault();
            setIsDragging(true);
        },
        onDragLeave: () => setIsDragging(false),
        onDrop: handleDrop,
    };
    const [cover, ...rest] = images;
    const openPicker = () => inputRef.current?.click();

    return (
        <div className={styles.gallery}>
            <input
                ref={inputRef}
                type="file"
                accept="image/*"
                multiple
                hidden
                onChange={(event) => {
                    addFiles(event.target.files);
                    event.target.value = "";
                }}
            />
            {cover ? (
                <figure className={styles.cover}>
                    {/* Local preview of a file the user picked; not a remote image. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={cover.url} alt={cover.name} />
                    <span className={styles.coverBadge}>Cover</span>
                    <button
                        type="button"
                        className={styles.deleteButton}
                        onClick={() => remove(cover)}
                        aria-label={`Remove ${cover.name}`}
                    >
                        <Trash2 size={18} aria-hidden />
                    </button>
                </figure>
            ) : (
                <button
                    type="button"
                    className={styles.emptyCover}
                    data-dragging={isDragging || undefined}
                    onClick={openPicker}
                    {...dropProps}
                >
                    <Upload size={32} strokeWidth={1.5} aria-hidden />
                    <span className={styles.emptyTitle}>Add product images</span>
                    <span className={styles.emptyHint}>Click to choose, or drag & drop</span>
                </button>
            )}
            <div className={styles.thumbs}>
                {rest.map((image) => (
                    <button
                        key={image.id}
                        type="button"
                        className={styles.thumb}
                        onClick={() => makeCover(image)}
                        aria-label={`Make ${image.name} the cover`}
                    >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={image.url} alt="" />
                    </button>
                ))}
                {images.length > 0 && images.length < MAX_IMAGES && (
                    <button
                        type="button"
                        className={styles.addTile}
                        data-dragging={isDragging || undefined}
                        onClick={openPicker}
                        {...dropProps}
                    >
                        <ImagePlus size={22} strokeWidth={1.5} aria-hidden />
                        <span className={styles.addTitle}>Add Images</span>
                        <span className={styles.addHint}>or drag & drop</span>
                    </button>
                )}
            </div>
        </div>
    );
}
