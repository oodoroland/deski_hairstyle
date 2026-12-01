"use client";

import { Alert } from "@/components/ui/alert";
import { RichTextEditor } from "@/components/rich-text/rich-text-editor";
import { TextField } from "@/components/ui/text-field";
import { MAX_DESCRIPTION_TEXT, MAX_FEATURES, MAX_TAGS } from "../catalogue-schemas";
import { useProductTags } from "../catalogue-queries";
import type { useProductCreateForm } from "../hooks/use-product-create-form";
import { CategorySelect } from "./category-select";
import { MediaGallery } from "./media-gallery";
import { NewVariantList } from "./new-variant-list";
import { PriceFields } from "./price-fields";
import { TagInput } from "./tag-input";
import styles from "./product-form.module.css";

type Form = ReturnType<typeof useProductCreateForm>;
type StepProps = Pick<Form, "fields" | "set" | "errors" | "variantList">;

/** Step 1: what every version shares. Prices belong to versions, so they come last. */
export function DetailsStep({ fields, set, errors }: StepProps) {
    const tagSuggestions = useProductTags().data?.items ?? [];
    return (
        <div className={styles.stepCard}>
            <h2 className={styles.cardHeader}>Product Details</h2>
            <div className={styles.cardBody}>
                <TextField
                    label="Product Name"
                    value={fields.name}
                    onChange={(event) => set.name(event.target.value)}
                    maxLength={120}
                    placeholder='e.g. 13x6 HD Lace Front Wig – Straight 24"'
                    error={errors.name}
                    required
                />
                <CategorySelect
                    value={fields.categoryId}
                    onChange={set.categoryId}
                    error={errors.categoryId}
                />
                <RichTextEditor
                    label="Product Description"
                    defaultValue=""
                    onChange={set.description}
                    maxLength={MAX_DESCRIPTION_TEXT}
                    placeholder="Describe the hair, the lace and how it wears."
                    error={errors.description}
                />
                <TagInput
                    label="Key Features"
                    values={fields.features}
                    onChange={set.features}
                    max={MAX_FEATURES}
                    maxLength={80}
                    placeholder="Add feature…"
                    error={errors.features}
                />
                <TagInput
                    label="Tags"
                    values={fields.tags}
                    onChange={set.tags}
                    max={MAX_TAGS}
                    maxLength={30}
                    placeholder="Add tag…"
                    hint="Words customers might search for, e.g. lace front."
                    suggestions={tagSuggestions}
                    error={errors.tags}
                />
            </div>
        </div>
    );
}

/** Step 2: images. Preview only until uploads arrive (Phase 6). */
export function MediaStep() {
    return (
        <div className={styles.stepCard}>
            <h2 className={styles.cardHeader}>Product Images</h2>
            <div className={styles.cardBody}>
                <p className={styles.fieldHint}>
                    The first image is the cover; choose a thumbnail to make it the cover.
                </p>
                <MediaGallery />
            </div>
        </div>
    );
}

/**
 * Step 4. One version: its price, SKU and stock. Several: prices every version
 * starts from, then one row per version for what differs.
 */
export function PricingStep({ fields, set, errors, variantList }: StepProps) {
    const sharedPrices = (
        <PriceFields values={fields.variant} onChange={set.variant} errors={errors} />
    );
    if (!variantList.isShown) {
        return (
            <div className={styles.stepCard}>
                <h2 className={styles.cardHeader}>Price & Stock</h2>
                <div className={styles.cardBody}>
                    {sharedPrices}
                    <div className={styles.pair}>
                        <TextField
                            label="SKU (Stock Keeping Unit)"
                            value={fields.variant.sku}
                            onChange={(event) => set.variant({ sku: event.target.value })}
                            maxLength={64}
                            placeholder="Generated if left blank"
                            error={errors.sku}
                        />
                        <TextField
                            label="Stock Quantity"
                            type="number"
                            min={0}
                            max={10_000}
                            step={1}
                            inputMode="numeric"
                            value={fields.variant.openingStock}
                            onChange={(event) => set.variant({ openingStock: event.target.value })}
                            placeholder="0"
                            hint="Units on the shelf now."
                            error={errors.openingStock}
                        />
                    </div>
                </div>
            </div>
        );
    }
    if (variantList.isTooMany) {
        return <Alert>Too many versions: go back to Versions and pick fewer values.</Alert>;
    }
    return (
        <>
            <div className={styles.stepCard}>
                <h2 className={styles.cardHeader}>Prices for every version</h2>
                <div className={styles.cardBody}>
                    <p className={styles.fieldHint}>
                        Every version starts with these. Change any version that differs below.
                    </p>
                    {sharedPrices}
                </div>
            </div>
            <NewVariantList
                groups={variantList.groups}
                rows={variantList.rows}
                edits={variantList.edits}
                base={fields.variant}
                defaultIndex={variantList.defaultIndex}
                removedCount={variantList.removedCount}
                errors={errors}
                onEdit={set.editRow}
                onRemove={set.removeRow}
                onRestore={set.restoreRows}
                onDefault={set.defaultRow}
            />
        </>
    );
}
