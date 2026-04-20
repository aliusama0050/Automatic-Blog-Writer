import sanitizeHtml from "sanitize-html";

export function sanitize(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat([
      "img",
      "h1",
      "h2",
      "h3",
      "section",
    ]),
    allowedAttributes: {
      "*": ["class", "id", "style", "aria-*", "role"],
      img: ["src", "alt", "title", "width", "height", "loading"],
    },
    // Remove all scripts & inline event handlers
    allowedSchemesByTag: {},
    disallowedTagsMode: "discard",
    // Optional: strip styles if you don’t trust them
    // allowedStyles: { '*': { color: [/^.*$/] } }
  });
}
