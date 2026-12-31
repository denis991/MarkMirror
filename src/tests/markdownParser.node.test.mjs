import test from "node:test";
import assert from "node:assert/strict";
import { MarkdownParser } from "../utils/markdownParser.js";

const parser = new MarkdownParser();

test("escapes raw HTML without requiring a browser document", () => {
  const result = parser.parse("Text <img src=x onerror=alert(1)> after");
  assert.match(result, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(result, /<img\b/i);
});

test("rejects script and data URLs in Markdown links", () => {
  const scriptLink = parser.parse("[run](javascript:alert(1))");
  const dataLink = parser.parse("[open](data:text/html,hi)");
  assert.doesNotMatch(scriptLink, /href="javascript:/i);
  assert.doesNotMatch(dataLink, /href="data:/i);
  assert.match(scriptLink, />run<\/p>/);
  assert.match(dataLink, />open<\/p>/);
});

test("blocks control-character-obfuscated URL schemes", () => {
  const result = parser.parse("[run](java\nscript:alert(1))");
  assert.doesNotMatch(result, /javascript:/i);
});

test("allows ordinary HTTP and relative Markdown links", () => {
  const result = parser.parse("[site](https://example.test) and [local](./notes.md)");
  assert.match(result, /href="https:\/\/example\.test"/);
  assert.match(result, /href="\.\/notes\.md"/);
});

test("rejects active content schemes in image sources but preserves alt text", () => {
  const result = parser.parse("![avatar](data:image/svg+xml,<svg onload=alert(1)>)");
  assert.doesNotMatch(result, /src="data:/i);
  assert.match(result, /avatar/);
});

test("fallback sanitizer removes event handlers and unsafe URL attributes", () => {
  const result = parser.sanitizeHTML('<kbd onclick="alert(1)">help</kbd><a href="javascript:alert(1)">run</a>');
  assert.doesNotMatch(result, /onclick/i);
  assert.doesNotMatch(result, /href="javascript:/i);
  assert.match(result, /<kbd>help<\/kbd>/);
});

test("task-list checkboxes remain disabled after fallback sanitization", () => {
  const result = parser.sanitizeHTML('<input type="checkbox" checked>');
  assert.match(result, /type="checkbox"/);
  assert.match(result, /disabled/);
});
