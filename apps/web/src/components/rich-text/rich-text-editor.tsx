"use client";

import { useId } from "react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { CharacterCount, Placeholder } from "@tiptap/extensions";
import { RichTextToolbar } from "./rich-text-toolbar";
import styles from "./rich-text.module.css";

type RichTextEditorProps = {
    label: string;
    /** Initial HTML. The editor owns its content afterwards (key the component to reset it). */
    defaultValue: string;
    onChange: (html: string) => void;
    /** Visible characters allowed; typing stops at the limit. */
    maxLength: number;
    placeholder?: string;
    required?: boolean;
    error?: string | undefined;
};

/**
 * Formatting limited to what the API keeps (lib/sanitize-html.ts on the API):
 * paragraphs, two heading levels, bold, italic, underline, lists and links.
 * Output is HTML; the API sanitises it again, so this is a convenience, not a guard.
 */
export function RichTextEditor(props: RichTextEditorProps) {
    const id = useId();
    const editor = useEditor({
        immediatelyRender: false, // rendered on the client only; avoids hydration mismatches
        extensions: [
            StarterKit.configure({
                heading: { levels: [2, 3] },
                code: false,
                codeBlock: false,
                blockquote: false,
                horizontalRule: false,
                link: { openOnClick: false, autolink: true, protocols: ["mailto"] },
            }),
            CharacterCount.configure({ limit: props.maxLength }),
            Placeholder.configure({ placeholder: props.placeholder ?? "" }),
        ],
        content: props.defaultValue,
        editorProps: {
            attributes: {
                class: styles.content ?? "",
                role: "textbox",
                "aria-multiline": "true",
                "aria-labelledby": `${id}-label`,
                ...(props.error
                    ? { "aria-invalid": "true", "aria-describedby": `${id}-error` }
                    : {}),
            },
        },
        onUpdate: ({ editor: e }) => props.onChange(e.isEmpty ? "" : e.getHTML()),
    });
    const characters = useEditorState({
        editor,
        selector: ({ editor: e }) => e?.storage.characterCount.characters() ?? 0,
    });

    return (
        <div className={styles.field}>
            <div className={styles.labelRow}>
                <span id={`${id}-label`} className={styles.label}>
                    {props.label}
                </span>
                {props.required && (
                    <span className={styles.required} aria-hidden>
                        *
                    </span>
                )}
            </div>
            <div className={styles.frame} data-invalid={props.error ? true : undefined}>
                {editor && <RichTextToolbar editor={editor} />}
                <EditorContent editor={editor} />
                <p className={styles.counter} aria-live="polite">
                    {characters} / {props.maxLength}
                </p>
            </div>
            {props.error && (
                <p id={`${id}-error`} className={styles.error}>
                    {props.error}
                </p>
            )}
        </div>
    );
}
