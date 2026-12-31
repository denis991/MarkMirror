import test from "node:test";
import assert from "node:assert/strict";
import { getPwaPaths } from "../utils/pwa-paths.js";

test("resolves PWA paths for a root-hosted deployment", () => {
  assert.deepEqual(getPwaPaths("https://example.test/src/utils/pwa.js"), {
    serviceWorkerUrl: "https://example.test/sw.js",
    manifestUrl: "https://example.test/manifest.json",
    scope: "/"
  });
});

test("keeps the repository subpath for GitHub Pages deployments", () => {
  assert.deepEqual(getPwaPaths("https://denis991.github.io/MarkMirror/src/utils/pwa.js"), {
    serviceWorkerUrl: "https://denis991.github.io/MarkMirror/sw.js",
    manifestUrl: "https://denis991.github.io/MarkMirror/manifest.json",
    scope: "/MarkMirror/"
  });
});

test("supports a project mounted below an additional path segment", () => {
  assert.equal(getPwaPaths("https://example.test/tools/MarkMirror/src/utils/pwa.js").scope, "/tools/MarkMirror/");
});
