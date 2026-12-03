"use client";

import type { KeyboardEvent } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useStepParam } from "@/lib/use-step-param";
import { useUnsavedChangesWarning } from "@/lib/use-unsaved-changes-warning";
import { useProductCreateForm } from "../hooks/use-product-create-form";
import {
    CREATE_STEPS,
    firstStepWithError,
    stepsWithErrors,
    type CreateStepId,
} from "../product-form-steps";
import { DetailsStep, MediaStep, PricingStep } from "./product-create-steps";
import { PendingMediaPicker } from "../media/pending-media-picker";
import { VersionsStep } from "./versions-step";
import { ProductFormLayout } from "./product-form-layout";
import { ProductTipsCard } from "./product-side-cards";
import { PublishCard, submitFor } from "./publish-card";
import { PublishChecklist, checklistSummary, type ChecklistItem } from "./publish-checklist";
import styles from "./product-form.module.css";

/** Enter in a text box must not save the form; only the Publish button does. */
export function preventEnterSubmit(event: KeyboardEvent<HTMLFormElement>) {
    const target = event.target as HTMLElement;
    if (event.key === "Enter" && target instanceof HTMLInputElement) event.preventDefault();
}

export function ProductCreateForm() {
    const [step, setStep] = useStepParam(CREATE_STEPS);
    const form = useProductCreateForm({
        onInvalid: (errors) => {
            const first = firstStepWithError(errors);
            if (first) setStep(first);
        },
    });
    const { fields, set, errors, variantList } = form;
    useUnsavedChangesWarning(form.isDirty);

    const stepProps = { fields, set, errors, variantList };
    const errorSteps = stepsWithErrors(errors);
    const versionCount = variantList.isShown ? variantList.rows.length : 1;
    const checklist: ChecklistItem<CreateStepId>[] = [
        { label: "Name", done: Boolean(fields.name.trim()), required: true, step: "details" },
        { label: "Category", done: Boolean(fields.categoryId), required: false, step: "details" },
        {
            label: "Description",
            done: Boolean(fields.description),
            required: false,
            step: "details",
        },
        { label: "Images", done: false, required: false, step: "media" },
        {
            label: fields.hasVersions ? `${versionCount} versions` : "One version",
            done: !fields.hasVersions || variantList.groups.length > 0,
            required: true,
            step: "versions",
        },
        {
            label: "Price",
            done: Boolean(fields.variant.price.trim()),
            required: true,
            step: "pricing",
        },
    ];
    const submit = submitFor(fields.publish.mode);

    return (
        <form onSubmit={form.handleSubmit} onKeyDown={preventEnterSubmit} noValidate>
            <ProductFormLayout
                current={step}
                onStepChange={setStep}
                steps={[
                    {
                        id: "details",
                        label: "Details",
                        hasError: errorSteps.has("details"),
                        content: <DetailsStep {...stepProps} />,
                    },
                    {
                        id: "media",
                        label: "Media",
                        content: (
                            <MediaStep>
                                <PendingMediaPicker value={form.media} onChange={form.setMedia} />
                            </MediaStep>
                        ),
                    },
                    {
                        id: "versions",
                        label: "Versions",
                        hasError: errorSteps.has("versions"),
                        content: (
                            <VersionsStep
                                hasVersions={fields.hasVersions}
                                onHasVersionsChange={set.hasVersions}
                                drafts={fields.drafts}
                                onDraftsChange={set.drafts}
                                total={variantList.total}
                                error={errors.options}
                            />
                        ),
                    },
                    {
                        id: "pricing",
                        label: "Price & Stock",
                        hasError: errorSteps.has("pricing"),
                        content: <PricingStep {...stepProps} />,
                    },
                ]}
                aside={
                    <>
                        <PublishCard
                            title="Publish"
                            wording="create"
                            value={fields.publish}
                            onChange={set.publish}
                            isSaving={form.isSaving}
                            error={errors.publishAt}
                            alert={errors.form ? <Alert>{errors.form}</Alert> : null}
                        >
                            <PublishChecklist items={checklist} onOpenStep={setStep} />
                        </PublishCard>
                        <ProductTipsCard />
                    </>
                }
                mobileBar={
                    <>
                        <p className={styles.barStatus}>{checklistSummary(checklist)}</p>
                        <Button type="submit" icon={submit.icon} isLoading={form.isSaving}>
                            {submit.label}
                        </Button>
                    </>
                }
            />
        </form>
    );
}
