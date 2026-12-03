import { z } from "zod";
import { errors, type FieldErrors } from "./errors.js";

/**
 * Parses untrusted input at the start of a handler (ADR-008). Returns typed,
 * trusted data or throws a 400 with one message per field.
 * Explicit call instead of middleware so the handler's input type is inferred.
 */
export function parseInput<S extends z.ZodType>(schema: S, input: unknown): z.infer<S> {
    const result = schema.safeParse(input);
    if (result.success) return result.data;

    const fields: FieldErrors = {};
    for (const issue of result.error.issues) {
        const key = issue.path.join(".") || "body";
        fields[key] ??= issue.message;
    }
    throw errors.validation(fields);
}

const uuidSchema = z.uuid();

/**
 * Route ids are UUIDs. A malformed id cannot match any row, so it is a 404,
 * not a 400, and it never reaches Prisma (which would throw a 500).
 */
export function parseId(value: unknown): string {
    const result = uuidSchema.safeParse(value);
    if (!result.success) throw errors.notFound();
    return result.data;
}
