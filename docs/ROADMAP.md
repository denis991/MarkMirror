# Project roadmap — MarkMirror

**Repository:** [denis991/MarkMirror](https://github.com/denis991/MarkMirror)  
**Current stage:** Existing static browser application; needs a fresh architecture, security, and behavior audit before feature expansion.

## Product goal

Make Markdown writing comfortable on desktop and mobile by keeping editing, rendered preview, document actions, and local persistence in one focused browser application.

## Current baseline

The repository contains a static HTML/CSS/JavaScript application. There is no package manifest or committed build system. The source tree includes:

- `index.html` — application shell and external library loading.
- `src/script/index.js` — application lifecycle and component coordination.
- `src/ui/` — CodeMirror editor, fallback editor, preview, analytics panel, and search/replace.
- `src/utils/` — Markdown parsing, local storage, file import/export, analytics, PWA and service-worker behavior.
- `src/style/` — application and editor-action styles.
- `src/tests/` — browser-run Markdown parser tests.
- `src/resource/` — operational notes and historical fix documents.

The root README still contains a placeholder image and template `yourusername` URLs. Its folder tree and some commands do not match the repository. Treat README feature claims as unverified until each one is traced to the current source and tested.

## Roadmap

### P0 — Establish the real baseline

- Map the startup sequence, import map, editor initialization, fallback path, preview rendering, settings, autosave, PWA registration, and event lifecycles.
- Record every external CDN dependency, version pin, integrity policy, fallback, and runtime failure mode.
- Run the existing browser test page and record what it covers. Do not invent a package manager or add a build system only for appearances.
- Remove placeholder URLs and images from the documentation; replace them only with verified repository URLs and genuine screenshots.
- Confirm whether the deployment URL and PWA install flow work on the current default branch.

**Exit criteria:** the repository map matches the source; setup/testing instructions work; README claims have evidence; all unresolved gaps are listed.

### P1 — Harden the editing and preview core

- Define a clear contract between editor, parser, preview, persistence, and file handling.
- Audit HTML sanitization and URL handling in Markdown parsing; ensure untrusted Markdown cannot execute arbitrary markup or unsafe URLs.
- Make autosave resilient to reloads, storage quota errors, and empty documents.
- Test Markdown import/export round trips and HTML export behavior.
- Keep CodeMirror loading failure recoverable through the simple editor fallback.
- Review search/replace and floating editor actions for correct state synchronization.

**Exit criteria:** the core write-preview-save-import-export workflow has focused tests; storage and parser errors are visible; untrusted Markdown is handled safely.

### P1 — Make the PWA dependable

- Verify manifest paths, icons, installability, service-worker scope, caching strategy, and update behavior.
- Test offline startup after a successful first load and define which actions require network access.
- Avoid serving stale application code with incompatible cached assets.
- Document how a new release invalidates caches and how users recover from a failed update.

**Exit criteria:** installation, offline behavior, and update flow pass a repeatable browser checklist across supported browsers.

### P1 — Accessibility and responsive quality

- Verify keyboard access for editor actions, dialogs, mobile tabs, search/replace, and settings.
- Test focus visibility, semantic labels, screen-reader announcements, color contrast, and narrow-screen layout.
- Respect `prefers-reduced-motion` and avoid relying on color alone for state.
- Keep the editor usable when the on-screen keyboard opens on mobile.

**Exit criteria:** keyboard-only and screen-reader smoke tests cover the main workflow; mobile layouts work at defined viewport widths.

### P2 — Release and maintenance

- Decide whether to retain a zero-build static distribution or add a build pipeline based on concrete dependency/security needs.
- Add CI that runs the actual test harness and checks deployable assets.
- Add a versioned changelog and a simple release checklist.
- Capture screenshots only from a running, verified build.

## Non-goals

- Do not rewrite the whole application into a framework without a demonstrated benefit.
- Do not add dependencies that duplicate existing browser capabilities.
- Do not promise offline behavior for features that require a network.
- Do not document analytics or privacy behavior before verifying what is collected and stored.

## Next execution milestones

1. Complete the source and runtime audit.
2. Repair README claims, repository paths, and installation guidance.
3. Audit Markdown sanitization, editor lifecycle, and local-storage failure cases.
4. Establish repeatable browser tests for the core editor workflow.
5. Validate PWA lifecycle and accessibility before adding major features.
