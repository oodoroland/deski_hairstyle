"use client";

import { useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { RichTextEditor } from "@/components/rich-text/rich-text-editor";
import { TextField } from "@/components/ui/text-field";
import { useStepParam } from "@/lib/use-step-param";
import { useUnsavedChangesWarning } from "@/lib/use-unsaved-changes-warning";
import { useProductTags, useUpdateProduct } from "../catalogue-queries";
import { useProductDelete } from "../hooks/use-product-delete";
import { MAX_DESCRIPTION_TEXT, MAX_FEATURES, MAX_TAGS, type Product } from "../catalogue-schemas";
import { useFieldErrors } from "@/lib/use-field-errors";
import { apiErrors, type FormErrors } from "../form-errors";
import { EDIT_STEPS, type EditStepId } from "../product-form-steps";
import { CategorySelect } from "./category-select";
import { LookPicker } from "./look-picker";
import { preventEnterSubmit } from "./product-create-form";
import { MediaStep } from "./product-create-steps";
import { useProductMedia } from "../media/media-queries";
import { ProductMediaEditor } from "../media/product-media-editor";
import { ProductFormLayout } from "./product-form-layout";
import { PublishCard, publishChoiceFrom, toPublishFields } from "./publish-card";
import { PublishChecklist, type ChecklistItem } from "./publish-checklist";
import { TagInput } from "./tag-input";
import { VariantList } from "./variant-list";
import styles from "./product-form.module.css";

/** Edit a product in the same steps as adding one: details, media, then its variants. */
export function ProductDetailsForm({ product }: { product: Product }) {
    const formId = useId();
    const router = useRouter();
    const updateProduct = useUpdateProduct();
    const { remove: removeProduct, isDeleting } = useProductDelete();
    const productMedia = useProductMedia(product.id);
    const tagSuggestions = useProductTags().data?.items ?? [];
    const [step, setStep] = useStepParam(EDIT_STEPS);
    const [name, setName] = useState(product.name);
    const [categoryId, setCategoryId] = useState(product.category?.id ?? "");
    const [description, setDescription] = useState(product.description);
    const [features, setFeatures] = useState(product.features);
    const [tags, setTags] = useState(product.tags);
    const [looks, setLooks] = useState(product.looks);
    const [publish, setPublish] = useState(() => publishChoiceFrom(product));
    const { errors, setErrors, clear } = useFieldErrors<FormErrors>();
    /** Changing a field clears its error straight away. */
    const edit =
        <T,>(setter: (value: T) => void, field: string) =>
        (value: T) => {
            setter(value);
            clear(field);
        };
    const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");

    const saved = publishChoiceFrom(product);
    const isDirty =
        name !== product.name ||
        categoryId !== (product.category?.id ?? "") ||
        description !== product.description ||
        features.join("\n") !== product.features.join("\n") ||
        tags.join("\n") !== product.tags.join("\n") ||
        looks.join() !== product.looks.join() ||
        publish.mode !== saved.mode ||
        publish.scheduledFor !== saved.scheduledFor;
    useUnsavedChangesWarning(isDirty && status !== "saving");

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const invalid: FormErrors = {};
        if (!name.trim()) invalid.name = "Name is required.";
        if (publish.mode === "schedule" && !publish.scheduledFor) {
            invalid.publishAt = "Choose a date and time.";
        }
        setErrors(invalid);
        if (invalid.name) setStep("details");
        if (Object.keys(invalid).length > 0) return;

        setStatus("saving");
        try {
            await updateProduct.mutateAsync([
                product.id,
                {
                    name: name.trim(),
                    description,
                    features,
                    tags,
                    looks,
                    categoryId: categoryId || null,
                    ...toPublishFields(publish),
                },
            ]);
            setStatus("saved");
        } catch (caught) {
            const failed = apiErrors(caught);
            setErrors(failed);
            if (Object.keys(failed).some((field) => field !== "form" && field !== "publishAt")) {
                setStep("details");
            }
            setStatus("idle");
        }
    }

    async function handleDelete() {
        if (await removeProduct(product)) router.push("/dashboard/products");
    }

    const activeVariants = product.variants.filter((variant) => variant.isActive).length;
    const mediaCount = productMedia.data?.media.length ?? 0;
    const checklist: ChecklistItem<EditStepId>[] = [
        { label: "Name", done: Boolean(name.trim()), required: true, step: "details" },
        { label: "Description", done: Boolean(description), required: false, step: "details" },
        { label: "Photos or videos", done: mediaCount > 0, required: false, step: "media" },
        {
            label: `${activeVariants} active variant${activeVariants === 1 ? "" : "s"}`,
            done: activeVariants > 0,
            required: true,
            step: "variants",
        },
    ];
    const detailsHaveErrors = Object.keys(errors).some((f) => f !== "form" && f !== "publishAt");

    const details = (
        <form id={formId} onSubmit={handleSubmit} onKeyDown={preventEnterSubmit} noValidate>
            <div className={styles.stepCard}>
                <h2 className={styles.cardHeader}>Product Details</h2>
                <div className={styles.cardBody}>
                    <TextField
                        label="Product Name"
                        value={name}
                        onChange={(event) => edit(setName, "name")(event.target.value)}
                        maxLength={120}
                        error={errors.name}
                        required
                    />
                    <CategorySelect
                        value={categoryId}
                        onChange={edit(setCategoryId, "categoryId")}
                        error={errors.categoryId}
                    />
                    <LookPicker
                        value={looks}
                        onChange={edit(setLooks, "looks")}
                        error={errors.looks}
                    />
                    <RichTextEditor
                        label="Product Description"
                        defaultValue={product.description}
                        onChange={edit(setDescription, "description")}
                        maxLength={MAX_DESCRIPTION_TEXT}
                        error={errors.description}
                    />
                    <TagInput
                        label="Key Features"
                        values={features}
                        onChange={edit(setFeatures, "features")}
                        max={MAX_FEATURES}
                        maxLength={80}
                        placeholder="Add feature…"
                        error={errors.features}
                    />
                    <TagInput
                        label="Tags"
                        values={tags}
                        onChange={edit(setTags, "tags")}
                        max={MAX_TAGS}
                        maxLength={30}
                        placeholder="Add tag…"
                        suggestions={tagSuggestions}
                        error={errors.tags}
                    />
                </div>
            </div>
        </form>
    );

    const saveButton = (
        <Button type="submit" form={formId} isLoading={status === "saving"}>
            Save changes
        </Button>
    );

    return (
        <ProductFormLayout
            current={step}
            onStepChange={setStep}
            steps={[
                { id: "details", label: "Details", hasError: detailsHaveErrors, content: details },
                {
                    id: "media",
                    label: "Media",
                    content: (
                        <MediaStep>
                            <ProductMediaEditor productId={product.id} />
                        </MediaStep>
                    ),
                },
                { id: "variants", label: "Variants", content: <VariantList product={product} /> },
            ]}
            aside={
                <PublishCard
                    title="Visibility"
                    wording="edit"
                    value={publish}
                    onChange={edit(setPublish, "publishAt")}
                    isSaving={status === "saving"}
                    error={errors.publishAt}
                    alert={errors.form ? <Alert>{errors.form}</Alert> : null}
                    submitLabel="Save changes"
                    formId={formId}
                >
                    <PublishChecklist items={checklist} onOpenStep={setStep} />
                    <Button
                        variant="danger"
                        icon={Trash2}
                        onClick={handleDelete}
                        isLoading={isDeleting}
                    >
                        Delete product
                    </Button>
                </PublishCard>
            }
            mobileBar={
                <>
                    <p className={styles.barStatus}>
                        {isDirty ? "Unsaved changes" : "No unsaved changes"}
                    </p>
                    {saveButton}
                </>
            }
        />
    );
}
