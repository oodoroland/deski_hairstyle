import { createInterface } from "node:readline";
import { Writable } from "node:stream";

export class PromptClosedError extends Error {
    constructor() {
        super("Input ended before all answers were given.");
    }
}

/**
 * Minimal terminal prompt for CLI scripts. Hidden answers are never echoed,
 * so passwords stay out of shell history, process lists and the screen.
 *
 * Lines are read through readline's async iterator, which buffers them: with
 * piped stdin all lines arrive at once, and `rl.question` would drop those
 * that arrive before the next question is asked.
 */
export function createPrompt() {
    let muted = false;
    const output = new Writable({
        write(chunk, encoding, callback) {
            if (!muted) process.stdout.write(chunk, encoding);
            callback();
        },
    });
    const rl = createInterface({
        input: process.stdin,
        output,
        terminal: Boolean(process.stdin.isTTY),
    });
    const lines = rl[Symbol.asyncIterator]();

    async function nextLine(): Promise<string> {
        const { value, done } = await lines.next();
        if (done) throw new PromptClosedError();
        return value;
    }

    async function ask(question: string): Promise<string> {
        process.stdout.write(question);
        return (await nextLine()).trim();
    }

    async function askHidden(question: string): Promise<string> {
        process.stdout.write(question);
        muted = true;
        try {
            return await nextLine();
        } finally {
            muted = false;
            process.stdout.write("\n");
        }
    }

    return { ask, askHidden, close: () => rl.close() };
}
