"use client";

import { SelectField } from "@/components/ui/select-field";
import { useCategories } from "../catalogue-queries";

type CategorySelectProps = {
    value: string;
    onChange: (categoryId: string) => void;
    error?: string | undefined;
};

/** Empty string means "no category". */
export function CategorySelect({ value, onChange, error }: CategorySelectProps) {
    const query = useCategories();
    const categories = query.data?.items ?? [];

    return (
        <SelectField
            label="Category"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            disabled={query.isPending}
            error={query.isError ? "Categories could not be loaded." : error}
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
