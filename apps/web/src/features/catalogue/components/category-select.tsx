"use client";

import { SelectField } from "@/components/ui/select-field";
import { useApiResource } from "@/lib/use-api-resource";
import { listCategories } from "../catalogue-api";

type CategorySelectProps = {
    value: string;
    onChange: (categoryId: string) => void;
    error?: string | undefined;
};

/** Empty string means "no category". */
export function CategorySelect({ value, onChange, error }: CategorySelectProps) {
    const { state } = useApiResource("categories", listCategories);
    const categories = state.status === "ready" ? state.data.items : [];

    return (
        <SelectField
            label="Category"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            disabled={state.status === "loading"}
            error={state.status === "error" ? "Categories could not be loaded." : error}
        >
            <option value="">No category</option>
            {categories.map((category) => (
                <option key={category.id} value={category.id}>
                    {category.name}
                </option>
            ))}
        </SelectField>
    );
}
