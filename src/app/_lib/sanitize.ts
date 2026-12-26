import DOMPurify from "isomorphic-dompurify";

const ALLOWED_TAGS = [
  "p",
  "b",
  "strong",
  "i",
  "em",
  "u",
  "br",
  "ul",
  "ol",
  "li",
  "h2",
  "h3",
  "a",
];

const ALLOWED_ATTR = ["href"];

export const sanitizePostHtml = (html: string): string =>
  DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
  });
