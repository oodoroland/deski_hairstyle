import sanitize from "sanitize-html";

/**
 * Product descriptions come from a rich-text editor and will be rendered on the
 * storefront, so they are cleaned here, on write, against a strict allowlist.
 * Anything not listed (scripts, styles, event handlers, images, iframes,
 * javascript: links) is removed. Links always open safely in a new tab.
 */
const OPTIONS: sanitize.IOptions = {
    allowedTags: ["p", "br", "h2", "h3", "strong", "em", "u", "s", "ul", "ol", "li", "a"],
    // target and rel are added by transformTags below, so they must be allowed too.
    allowedAttributes: { a: ["href", "target", "rel"] },
    allowedSchemes: ["http", "https", "mailto"],
    allowProtocolRelative: false,
    disallowedTagsMode: "discard",
    transformTags: {
        // The editor's <b>/<i> and older pasted markup map onto the allowlist.
        b: "strong",
        i: "em",
        h1: "h2",
        h4: "h3",
        a: (tagName, attribs) => ({
            tagName,
            attribs: {
                ...(attribs.href ? { href: attribs.href } : {}),
                target: "_blank",
                rel: "noopener noreferrer nofollow",
            },
        }),
    },
    exclusiveFilter: (frame) => frame.tag === "a" && !frame.attribs.href,
};

export function sanitizeDescription(html: string): string {
    const clean = sanitize(html, OPTIONS).trim();
    // An editor left empty produces "<p></p>"; store that as no description.
    return textLength(clean) === 0 ? "" : clean;
}

/** Visible characters, as the editor's counter shows them. */
export function textLength(html: string): number {
    const text = sanitize(html, { allowedTags: [], allowedAttributes: {} });
    return decodeEntities(text).trim().length;
}

function decodeEntities(text: string): string {
    return text
        .replace(/&nbsp;/g, " ")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&amp;/g, "&");
}
