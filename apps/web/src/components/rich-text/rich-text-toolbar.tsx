"use client";

import type { Editor } from "@tiptap/react";
import { useEditorState } from "@tiptap/react";
import { useState } from "react";
import {
    Bold,
    ChevronDown,
    Italic,
    Link,
    List,
    ListOrdered,
    Redo2,
    Underline,
    Undo2,
    type LucideIcon,
} from "lucide-react";
import { LinkDialog } from "./link-dialog";
import styles from "./rich-text.module.css";

type BlockType = "paragraph" | "h2" | "h3";

/** Links must be web or email addresses; anything else gets https:// in front. */
export function normalizeLink(input: string): string | null {
    const value = input.trim();
    if (!value) return null;
    if (/^(https?:\/\/|mailto:)/i.test(value)) return value;
    if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return null; // javascript:, data:, …
    return `https://${value}`;
}

export function RichTextToolbar({ editor }: { editor: Editor }) {
    const [editingLink, setEditingLink] = useState<{ current: string | undefined } | null>(null);
    const state = useEditorState({
        editor,
        selector: ({ editor: e }) => ({
            block: (e.isActive("heading", { level: 2 })
                ? "h2"
                : e.isActive("heading", { level: 3 })
                  ? "h3"
                  : "paragraph") as BlockType,
            bold: e.isActive("bold"),
            italic: e.isActive("italic"),
            underline: e.isActive("underline"),
            bulletList: e.isActive("bulletList"),
            orderedList: e.isActive("orderedList"),
            link: e.isActive("link"),
            canUndo: e.can().undo(),
            canRedo: e.can().redo(),
        }),
    });

    function setBlock(block: BlockType) {
        const chain = editor.chain().focus();
        if (block === "paragraph") chain.setParagraph().run();
        else chain.setHeading({ level: block === "h2" ? 2 : 3 }).run();
    }

    function editLink() {
        setEditingLink({ current: editor.getAttributes("link").href as string | undefined });
    }

    function applyLink(href: string | null) {
        setEditingLink(null);
        const chain = editor.chain().focus().extendMarkRange("link");
        if (href) chain.setLink({ href }).run();
        else chain.unsetLink().run();
    }

    const button = (
        label: string,
        Icon: LucideIcon,
        onClick: () => void,
        pressed?: boolean,
        disabled?: boolean,
    ) => (
        <button
            type="button"
            className={styles.toolButton}
            // A mouse press must not take focus from the editor: Tiptap hands it back
            // only on the next frame, and anything typed in between is lost.
            onMouseDown={(event) => event.preventDefault()}
            onClick={onClick}
            aria-label={label}
            aria-pressed={pressed}
            disabled={disabled}
            title={label}
        >
            <Icon size={18} strokeWidth={2} aria-hidden />
        </button>
    );

    return (
        <div className={styles.toolbar} role="toolbar" aria-label="Formatting">
            <label className={styles.blockSelect}>
                <span className="visually-hidden">Text style</span>
                <select
                    value={state.block}
                    onChange={(event) => setBlock(event.target.value as BlockType)}
                >
                    <option value="paragraph">Paragraph</option>
                    <option value="h2">Heading</option>
                    <option value="h3">Subheading</option>
                </select>
                <ChevronDown size={16} aria-hidden />
            </label>
            <span className={styles.divider} aria-hidden />
            {button("Bold", Bold, () => editor.chain().focus().toggleBold().run(), state.bold)}
            {button(
                "Italic",
                Italic,
                () => editor.chain().focus().toggleItalic().run(),
                state.italic,
            )}
            {button(
                "Underline",
                Underline,
                () => editor.chain().focus().toggleUnderline().run(),
                state.underline,
            )}
            <span className={styles.divider} aria-hidden />
            {button(
                "Bulleted list",
                List,
                () => editor.chain().focus().toggleBulletList().run(),
                state.bulletList,
            )}
            {button(
                "Numbered list",
                ListOrdered,
                () => editor.chain().focus().toggleOrderedList().run(),
                state.orderedList,
            )}
            <span className={styles.divider} aria-hidden />
            {button("Link", Link, editLink, state.link)}
            {editingLink && (
                <LinkDialog
                    current={editingLink.current}
                    normalize={normalizeLink}
                    onSave={applyLink}
                    onRemove={() => applyLink(null)}
                    onClose={() => setEditingLink(null)}
                />
            )}
            <span className={styles.divider} aria-hidden />
            {button(
                "Undo",
                Undo2,
                () => editor.chain().focus().undo().run(),
                undefined,
                !state.canUndo,
            )}
            {button(
                "Redo",
                Redo2,
                () => editor.chain().focus().redo().run(),
                undefined,
                !state.canRedo,
            )}
        </div>
    );
}
