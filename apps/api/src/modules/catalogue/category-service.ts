import { errors } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import {
    isForeignKeyViolation,
    isRecordNotFound,
    isUniqueViolation,
} from "../../lib/prisma-errors.js";
import type { CategoryInput } from "./catalogue-schemas.js";
import { slugify } from "./slug.js";

const categorySelect = {
    id: true,
    name: true,
    slug: true,
    _count: { select: { products: true } },
} as const;

type CategoryRow = { id: string; name: string; slug: string; _count: { products: number } };

function toCategory({ _count, ...category }: CategoryRow) {
    return { ...category, productCount: _count.products };
}

function duplicateName(error: unknown): never {
    if (isUniqueViolation(error, "slug")) {
        throw errors.conflict("A category with this name already exists.");
    }
    throw error;
}

/** Few categories exist; returned in full, by name. */
export async function listCategories() {
    const rows = await prisma.category.findMany({
        select: categorySelect,
        orderBy: { name: "asc" },
    });

    return rows.map(toCategory);
}

export async function createCategory({ name }: CategoryInput) {
    const row = await prisma.category
        .create({ data: { name, slug: slugify(name) }, select: categorySelect })
        .catch(duplicateName);
    return toCategory(row);
}

export async function renameCategory(id: string, { name }: CategoryInput) {
    const row = await prisma.category
        .update({ where: { id }, data: { name, slug: slugify(name) }, select: categorySelect })
        .catch((error: unknown) => {
            if (isRecordNotFound(error)) throw errors.notFound();
            return duplicateName(error);
        });
    return toCategory(row);
}

/** Refused while products use it (FK restrict), so no product silently loses its category. */
export async function deleteCategory(id: string) {
    await prisma.category.delete({ where: { id } }).catch((error: unknown) => {
        if (isRecordNotFound(error)) throw errors.notFound();
        if (isForeignKeyViolation(error)) {
            throw errors.conflict("Move or delete this category's products first.");
        }
        throw error;
    });
}
