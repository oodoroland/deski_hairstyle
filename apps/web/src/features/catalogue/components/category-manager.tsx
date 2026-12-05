"use client";

import { useState, type FormEvent } from "react";
import { Plus, Tags } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { SearchField } from "@/components/ui/search-field";
import { Skeleton } from "@/components/ui/skeleton";
import { TextField } from "@/components/ui/text-field";
import { errorMessage } from "@/lib/api-error";
import { useCategories, useCreateCategory } from "../catalogue-queries";
import { CategoryRow } from "./category-row";
import styles from "./categories.module.css";

/** Common hair-shop groupings, offered as one-tap adds while a shop is setting up. */
const SUGGESTIONS = ["Lace wigs", "Bundles", "Closures & frontals", "Hair care", "Accessories"];
const SUGGEST_UNTIL = 5;
/** Search appears once the list is long enough to need it. */
const SEARCH_FROM = 8;

/** Add, find, rename and delete the groups products are shown in. */
export function CategoryManager() {
    const categories = useCategories();
    const createCategory = useCreateCategory();
    const [name, setName] = useState("");
    const [search, setSearch] = useState("");

    const items = categories.data?.items ?? [];
    const taken = new Set(items.map((category) => category.name.toLowerCase()));
    const suggestions =
        items.length < SUGGEST_UNTIL ? SUGGESTIONS.filter((s) => !taken.has(s.toLowerCase())) : [];
    const query = search.trim().toLowerCase();
    const shown = query ? items.filter((c) => c.name.toLowerCase().includes(query)) : items;


    function add(value: string) {
        if (!value.trim() || createCategory.isPending) return;
        createCategory.mutate([value.trim()], { onSuccess: () => setName("") });
    }

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        add(name);
    }

    return (
        <div className={styles.page}>
            <section className={styles.card} aria-labelledby="add-category-title">
                <h2 id="add-category-title" className={styles.cardHeader}>
                    <Plus size={20} aria-hidden /> Add a category
                </h2>
                <div className={styles.body}>
                    <form className={styles.addRow} onSubmit={handleSubmit}>
                        <div className={styles.addInput}>
                            <TextField
                                label="New category"
                                value={name}
                                onChange={(event) => {
                                    setName(event.target.value);
                                    createCategory.reset();
                                }}
                                maxLength={120}
                                placeholder="e.g. Lace wigs"
                            />
                        </div>
                        <Button
                            type="submit"
                            icon={Plus}
                            isLoading={createCategory.isPending}
                            disabled={!name.trim()}
                            className={styles.addButton}
                        >
                            Add category
                        </Button>
                    </form>
                    {createCategory.error && <Alert>{errorMessage(createCategory.error)}</Alert>}
                    {suggestions.length > 0 && (
                        <div className={styles.suggestions}>
                            <p className={styles.muted}>Quick add:</p>
                            {suggestions.map((suggestion) => (
                                <button
                                    key={suggestion}
                                    type="button"
                                    className={styles.chip}
                                    onClick={() => add(suggestion)}
                                    disabled={createCategory.isPending}
                                >
                                    <Plus size={14} aria-hidden /> {suggestion}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            <section className={styles.card} aria-labelledby="category-list-title">
                <h2 id="category-list-title" className={styles.cardHeader}>
                    <Tags size={20} aria-hidden /> All categories
                    {categories.data && <span className={styles.count}>{items.length}</span>}
                </h2>
                {items.length > SEARCH_FROM && (
                    <div className={styles.searchRow}>
                        <SearchField
                            label="Search categories"
                            value={search}
                            onChange={setSearch}
                        />
                    </div>
                )}
                {categories.isError ? (
                    <div className={styles.body}>
                        <Alert
                            action={
                                <Button variant="secondary" onClick={() => categories.refetch()}>
                                    Retry
                                </Button>
                            }
                        >
                            {errorMessage(categories.error)}
                        </Alert>
                    </div>
                ) : categories.isPending ? (
                    <div className={styles.body} aria-busy="true">
                        <span className="visually-hidden">Loading categories…</span>
                        {[0, 1, 2].map((n) => (
                            <Skeleton key={n} height={56} />
                        ))}
                    </div>
                ) : shown.length === 0 ? (
                    <p className={styles.empty}>
                        {query
                            ? "No categories match."
                            : "No categories yet. Add one above, for example Lace wigs or Bundles."}
                    </p>
                ) : (
                    <>
                        <ul className={styles.list} aria-label="Categories">
                            {shown.map((category) => (
                                <CategoryRow key={category.id} category={category} />
                            ))}
                        </ul>
                        <p className={styles.footnote}>
                            A category can be deleted once no products use it.
                        </p>
                    </>
                )}
            </section>
        </div>
    );
}
