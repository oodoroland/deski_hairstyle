import { describe, expect, it } from "vitest";
import { sanitizeDescription, textLength } from "./sanitize-html.js";

describe("sanitizeDescription", () => {
    it("keeps the editor's formatting", () => {
        const html =
            "<h2>Why</h2><p><strong>Soft</strong>, <em>silky</em> and <u>long</u>.</p>" +
            "<ul><li>One</li></ul><ol><li>Two</li></ol>";
        expect(sanitizeDescription(html)).toBe(html);
    });

    it("removes scripts, handlers, styles, images and iframes", () => {
        const dirty =
            '<p onclick="steal()" style="color:red">Hi<script>alert(1)</script></p>' +
            '<img src=x onerror="alert(1)"><iframe src="https://evil.test"></iframe>';
        expect(sanitizeDescription(dirty)).toBe("<p>Hi</p>");
    });

    it("allows only http, https and mailto links, opened safely", () => {
        expect(sanitizeDescription('<a href="https://deski.ng">Shop</a>')).toBe(
            '<a href="https://deski.ng" target="_blank" rel="noopener noreferrer nofollow">Shop</a>',
        );
        // The link is dropped, leaving an empty paragraph, which is stored as no description.
        expect(sanitizeDescription('<p><a href="javascript:alert(1)">x</a></p>')).toBe("");
        expect(sanitizeDescription('<a href="//evil.test">x</a>y')).toBe("y");
        expect(
            sanitizeDescription('<a href="https://x.test" target="_self" rel="opener">x</a>'),
        ).toContain('rel="noopener noreferrer nofollow"');
    });

    it("maps b, i and h1 onto the allowlist and stores an empty editor as empty", () => {
        expect(sanitizeDescription("<h1>T</h1><p><b>a</b><i>b</i></p>")).toBe(
            "<h2>T</h2><p><strong>a</strong><em>b</em></p>",
        );
        expect(sanitizeDescription("<p></p>")).toBe("");
        expect(sanitizeDescription("<p> &nbsp; </p>")).toBe("");
    });

    it("keeps plain text as text, escaped", () => {
        expect(sanitizeDescription("Fish & chips <3")).toBe("Fish &amp; chips &lt;3");
    });
});

describe("textLength", () => {
    it("counts visible characters only", () => {
        expect(textLength("<p><strong>Hi</strong> &amp; bye</p>")).toBe(8);
        expect(textLength("<p></p>")).toBe(0);
    });
});
