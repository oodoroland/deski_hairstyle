import { AppError } from "../lib/errors.js";
import { prisma } from "../lib/prisma.js";
import { ownerCredentialsSchema, type OwnerCredentials } from "../modules/auth/auth-schemas.js";
import { PromptClosedError, createPrompt } from "./prompt.js";

/** Prompts for email + password (twice) and validates them with the owner rules. */
export async function promptOwnerCredentials(passwordLabel: string): Promise<OwnerCredentials> {
    const prompt = createPrompt();
    try {
        const email = await prompt.ask("Owner email: ");
        const password = await prompt.askHidden(`${passwordLabel}: `);
        const confirmation = await prompt.askHidden("Confirm password: ");
        if (password !== confirmation) throw new CliError("Passwords do not match.");

        const result = ownerCredentialsSchema.safeParse({ email, password });
        if (!result.success) {
            const problems = result.error.issues.map(
                (issue) => `  - ${issue.path.join(".")}: ${issue.message}`,
            );
            throw new CliError(`Invalid input:\n${problems.join("\n")}`);
        }
        return result.data;
    } finally {
        prompt.close();
    }
}

export class CliError extends Error {}

/** Runs a CLI task with consistent output and exit codes. Never prints passwords. */
export function runCli(task: () => Promise<string>) {
    task()
        .then((message) => console.log(message))
        .catch((error: unknown) => {
            const expected =
                error instanceof CliError ||
                error instanceof AppError ||
                error instanceof PromptClosedError;
            console.error(expected ? `Error: ${(error as Error).message}` : error);
            process.exitCode = 1;
        })
        .finally(() => prisma.$disconnect());
}
