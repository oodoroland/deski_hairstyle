"use client";

import { useState, type FormEvent } from "react";
import type { ProductLook } from "../product-looks";
import { useRouter } from "next/navigation";
import { useCreateProduct } from "../catalogue-queries";
import { attachPendingMedia } from "../media/attach-pending-media";
import type { PendingMedia } from "../media/pending-media-picker";
import { useToast } from "@/components/ui/toast";
import type { VariantFormValues } from "../catalogue-schemas";
import { EMPTY_VARIANT } from "../components/variant-fields";
import { toPublishFields, type PublishChoice } from "../components/publish-card";
import { useFieldErrors } from "@/lib/use-field-errors";
import { apiErrors, type FormErrors } from "../form-errors";
import { buildNewVariants, type NewVariantRow, type VariantEdit } from "../new-variants";
import {
    MAX_VARIANTS_ON_CREATE,
    combinationKey,
    combinations,
    optionGroups,
    optionsError,
    type OptionDraft,
} from "../variant-combinations";

type Options = {
    /** Called with the errors of a save that did not go through (to open the right step). */
    onInvalid?: (errors: FormErrors) => void;
};

/** With one variant its errors belong on the Details fields: "variants.0.price" becomes "price". */
function singleVariantErrors(errors: FormErrors): FormErrors {
    return Object.fromEntries(
        Object.entries(errors).map(([key, message]) => [
            key.replace(/^variants\.0\./, ""),
            message,
        ]),
    );
}

const withoutRowErrors = (errors: FormErrors): FormErrors =>
    Object.fromEntries(Object.entries(errors).filter(([key]) => !key.startsWith("variants.")));

/** All add-product state and submission. The form component only lays it out. */
export function useProductCreateForm({ onInvalid }: Options = {}) {
    const router = useRouter();
    const createProduct = useCreateProduct();
    const [name, setName] = useState("");
    const [categoryId, setCategoryId] = useState("");
    const [description, setDescription] = useState("");
    const [features, setFeatures] = useState<string[]>([]);
    const [tags, setTags] = useState<string[]>([]);
    const [looks, setLooks] = useState<ProductLook[]>([]);
    const [variant, setVariant] = useState<VariantFormValues>(EMPTY_VARIANT);
    /** The answer to "does it come in different versions?"; options only count when true. */
    const [hasVersions, setHasVersions] = useState(false);
    const [drafts, setDrafts] = useState<OptionDraft[]>([]);
    /** Per-combination changes, kept by key so they survive picking more options. */
    const [edits, setEdits] = useState<Record<string, VariantEdit>>({});
    const [removed, setRemoved] = useState<string[]>([]);
    const [defaultKey, setDefaultKey] = useState<string | null>(null);
    const [publish, setPublish] = useState<PublishChoice>({ mode: "now", scheduledFor: "" });
    const [media, setMedia] = useState<PendingMedia[]>([]);
    const toast = useToast();
    const { errors, setErrors, clear } = useFieldErrors<FormErrors>();
    // Stays true after success until navigation, so the button cannot be pressed twice.
    const [isSaving, setIsSaving] = useState(false);

    const groups = hasVersions ? optionGroups(drafts) : [];
    const allCombinations = combinations(groups);
    const isTooMany = allCombinations.length > MAX_VARIANTS_ON_CREATE;
    /** Several combinations: one row per version. One: the single price and stock fields. */
    const hasVariantList = allCombinations.length > 1;
    const rows: NewVariantRow[] = isTooMany
        ? []
        : allCombinations
              .map((options) => ({ key: combinationKey(options), options }))
              .filter((row) => !removed.includes(row.key));
    const defaultIndex = Math.max(
        0,
        rows.findIndex((row) => row.key === defaultKey),
    );

    const patchVariant = (patch: Partial<VariantFormValues>) => {
        setVariant((current) => ({ ...current, ...patch }));
        clear(...Object.keys(patch));
    };
    /** A setter that also clears the error of the field it changes. */
    const clearing =
        <T>(setter: (value: T) => void, field: string) =>
        (value: T) => {
            setter(value);
            clear(field);
        };
    /** Rows move when options change, so their errors no longer point at the right row. */
    const changingRows =
        <T>(setter: (value: T) => void) =>
        (value: T) => {
            setter(value);
            setErrors((current) => withoutRowErrors(current));
            clear("options");
        };

    function editRow(key: string, index: number, patch: VariantEdit) {
        setEdits((current) => ({ ...current, [key]: { ...current[key], ...patch } }));
        clear(...Object.keys(patch).map((field) => `variants.${index}.${field}`));
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isSaving) return;

        const built = buildNewVariants(variant, rows, edits, { asList: hasVariantList });
        const nextErrors: FormErrors = { ...built.errors };
        if (!name.trim()) nextErrors.name = "Name is required.";
        const optionsProblem = !hasVersions
            ? null
            : isTooMany
              ? `That makes ${allCombinations.length} versions; at most ${MAX_VARIANTS_ON_CREATE} at once.`
              : optionsError(drafts);
        if (optionsProblem) nextErrors.options = optionsProblem;
        if (publish.mode === "schedule" && !publish.scheduledFor) {
            nextErrors.publishAt = "Choose a date and time.";
        }
        setErrors(nextErrors);
        if (Object.keys(nextErrors).length > 0) {
            onInvalid?.(nextErrors);
            return;
        }

        setIsSaving(true);
        try {
            const { product } = await createProduct.mutateAsync([
                {
                    name: name.trim(),
                    description,
                    features,
                    tags,
                    looks,
                    categoryId: categoryId || null,
                    ...toPublishFields(publish),
                    variants: built.variants,
                    defaultIndex,
                },
            ]);
            const notAdded = await attachPendingMedia(product.id, media);
            if (notAdded > 0) {
                toast.error(
                    `${notAdded} of the photos and videos could not be added`,
                    "Add them again on the Media step.",
                );
            }
            router.push(`/dashboard/products/${product.id}`);
        } catch (caught) {
            const failed = apiErrors(caught);
            const shown = hasVariantList ? failed : singleVariantErrors(failed);
            setErrors(shown);
            onInvalid?.(shown);
            setIsSaving(false);
        }
    }

    // Anything typed or chosen counts; used to warn before leaving the page.
    const isDirty =
        !isSaving &&
        Boolean(
            name ||
            categoryId ||
            description ||
            features.length ||
            tags.length ||
            looks.length ||
            drafts.length ||
            media.length ||
            Object.entries(variant).some(([key, value]) => key !== "options" && value),
        );

    return {
        isDirty,
        /** Uploaded already; attached once the product is created. */
        media,
        setMedia,
        fields: {
            name,
            categoryId,
            description,
            features,
            tags,
            looks,
            variant,
            hasVersions,
            drafts,
            publish,
        },
        variantList: {
            groups,
            isShown: hasVariantList,
            isTooMany,
            total: allCombinations.length,
            rows,
            edits,
            defaultIndex,
            removedCount: hasVariantList ? allCombinations.length - rows.length : 0,
        },
        set: {
            name: clearing(setName, "name"),
            categoryId: clearing(setCategoryId, "categoryId"),
            description: clearing(setDescription, "description"),
            features: clearing(setFeatures, "features"),
            tags: clearing(setTags, "tags"),
            looks: clearing(setLooks, "looks"),
            variant: patchVariant,
            hasVersions: changingRows(setHasVersions),
            drafts: changingRows(setDrafts),
            publish: clearing(setPublish, "publishAt"),
            editRow,
            removeRow: changingRows((key: string) => setRemoved((current) => [...current, key])),
            restoreRows: () => changingRows(setRemoved)([]),
            defaultRow: setDefaultKey,
        },
        errors,
        isSaving,
        handleSubmit,
    };
}
