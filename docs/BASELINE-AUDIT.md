# MarkMirror baseline audit

**Audit date:** 2026-12-24  
**Audited base:** `main` at `b89bd5152d424acc96d74e42b82ab86f77ff7b33`  
**Backlog task:** `MM-001` — inspect source tree, package scripts, dependencies, and architecture.  
**Scope:** static repository inspection. This report does not claim that browser behavior, deployment, PWA installation, or the test suite was executed.

## Executive summary

MarkMirror is an existing static browser application built with HTML, CSS, and native JavaScript modules. It has a real editor/preview workflow, local persistence, file import/export, search and replace, usage analytics, and a PWA implementation.

The repository does **not** contain a package manifest, lockfile, build system, automated command-line test runner, or GitHub Actions workflow. The only committed test harness is a browser page focused on the Markdown parser.

The source is divided into useful UI and utility modules, but the application controller is large and coordinates most lifecycle and UI behavior. The most urgent findings are in the PWA paths: the application registers a service-worker URL that is absent from the repository, and the worker's precache list points to test files at paths that do not exist. The current root-absolute paths also do not match the project-subpath deployment URL described by the documentation.

**Conclusion:** the project has a usable implementation foundation, but PWA/offline claims and deployment instructions should not be treated as verified until the path issues are resolved and browser validation is added.

## 1. Repository structure

The audited tree is:

```text
MarkMirror/
├── index.html
├── manifest.json
├── browserconfig.xml
├── favicon.ico
├── .gitignore
├── LICENSE
├── README.md
├── docs/
│   └── ROADMAP.md
└── src/
    ├── img/
    │   ├── application icons
    │   └── logoMarkMirror.svg
    ├── script/
    │   └── index.js
    ├── ui/
    │   ├── editor.js
    │   ├── simpleEditor.js
    │   ├── preview.js
    │   ├── analyticsPanel.js
    │   └── searchReplace.js
    ├── utils/
    │   ├── markdownParser.js
    │   ├── storage.js
    │   ├── fileHandler.js
    │   ├── analytics.js
    │   ├── editor-actions.js
    │   ├── pwa.js
    │   ├── sw.js
    │   ├── generate-icons.html
    │   └── favicon-generator.html
    ├── style/
    │   ├── index.css
    │   └── editor-actions.css
    ├── tests/
    │   ├── index.html
    │   └── markdownParser.test.js
    └── resource/
        ├── deployment and PWA notes
        ├── editor-action troubleshooting
        └── historical fix/test notes
```

The tree above groups supporting files for readability; the actual paths remain in the repository. In particular, the service worker and test page are under `src/`, not at the repository root.

### Build and package tooling

| Item | Observed state |
|---|---|
| `package.json` | Not present |
| npm/yarn/pnpm lockfile | Not present |
| Build configuration | Not present |
| Package scripts | None |
| Node-based test command | None |
| GitHub Actions workflows | None in this repository |
| Runtime model | Static HTML/CSS and browser ES modules |
| Existing tests | Browser-based Markdown parser harness at `src/tests/index.html` |

There is no reason to introduce a framework or package manager as part of this audit. First establish reliable behavior and tests for the existing static application; select build tooling only if a concrete requirement justifies it.

## 2. Architecture map

The current flow is:

```text
index.html
  ├── CSS and browser libraries
  ├── editor-actions.js (global helper)
  └── src/script/index.js
        └── MarkMirrorApp
              ├── MarkdownEditor (dynamic import)
              │     └── SimpleEditor fallback
              ├── PreviewPanel
              │     └── MarkdownParser
              ├── Storage
              ├── FileHandler
              ├── SearchReplace
              ├── Analytics
              │     └── AnalyticsPanel
              └── PWAManager
                    └── service worker (path mismatch; see F-01)
```

### Module responsibilities

| Area | Files | Responsibility |
|---|---|---|
| Application composition | `src/script/index.js` | Startup, settings, event wiring, editor lifecycle, import/export actions, and coordination of UI modules |
| Editor | `src/ui/editor.js`, `src/ui/simpleEditor.js` | CodeMirror editor with a textarea fallback |
| Preview | `src/ui/preview.js`, `src/utils/markdownParser.js` | Plain-text and HTML preview, Markdown parsing, syntax highlighting integration |
| Persistence | `src/utils/storage.js` | Document and settings persistence through browser storage |
| Files | `src/utils/fileHandler.js` | Local Markdown import and Markdown/HTML export |
| Search | `src/ui/searchReplace.js` | Search, replace, options, navigation, and confirmation UI |
| Usage analytics | `src/utils/analytics.js`, `src/ui/analyticsPanel.js` | Session/document usage counters and their panel |
| PWA | `src/utils/pwa.js`, `src/utils/sw.js`, `manifest.json` | Install prompt, worker registration, caching, updates, and application metadata |
| Editor actions | `src/utils/editor-actions.js`, `src/style/editor-actions.css` | Additional editor controls loaded as a global script |

The application bootstrap creates the storage, file, analytics, panel, and PWA services, then initializes the theme, editor, preview, UI, search/replace, editor actions, saved content, and autosave. The editor itself is dynamically imported; a simple textarea implementation is used when that import fails.

### Architectural observations

- The application has recognizable boundaries between editor, preview, storage, file handling, search, analytics, and PWA behavior.
- `src/script/index.js` is a large orchestration module (1,775 lines in the audited revision) and owns many event handlers and UI workflows. This is a maintainability concern, not proof of a current defect.
- `src/ui/searchReplace.js` is also a large module. Its UI construction, event wiring, matching, and replacement logic deserve a separate focused audit.
- `editor-actions.js` is loaded as a classic global script rather than through the module graph. Its integration contract should be documented and tested explicitly.
- The PWA boundary is not currently connected to a service-worker file at the URL that the application requests.

## 3. External dependencies

The browser loads dependencies directly from CDNs; they are not installed from a package manifest.

| Dependency | Current source | Observed version policy | Role |
|---|---|---|---|
| CodeMirror modules | `cdn.skypack.dev/@codemirror/...` import map | Package URLs do not pin explicit versions | Main editor, Markdown language support, theme, autocomplete |
| Highlight.js | cdnjs | `11.9.0` | Code syntax highlighting |
| DOMPurify | jsDelivr | `3.0.5` | HTML sanitization when available |
| Marked.js | jsDelivr | `9.1.6` | Optional external Markdown parser comparison |

The CodeMirror imports are listed in the import map in `index.html`; the other browser libraries are loaded through stylesheet/script tags. The CodeMirror URLs do not specify exact package versions. The CDN script/style tags also do not declare Subresource Integrity hashes.

The application has a fallback editor if the CodeMirror dynamic import fails. That fallback is useful, but it does not remove the need to pin and review the primary editor dependency graph.

**Dependency recommendation:** before adding a package manager, decide whether the project should remain CDN-based or adopt a reproducible vendored/bundled dependency strategy. Do not mix the two approaches without a clear reason. Any selected strategy should define version pinning, update review, license review, and integrity policy.

## 4. Existing test coverage

The current test harness consists of:

- `src/tests/index.html` — a browser page with controls to run parser tests and open a parser demo.
- `src/tests/markdownParser.test.js` — a small custom test runner and parser-focused test cases.

The test file contains 15 cases covering headings, text formatting, inline code, links, images, unordered and ordered lists, task lists, blockquotes, fenced code blocks, tables, horizontal rules, paragraphs, mixed content, and HTML escaping.

This is useful baseline coverage for the parser, but it is not an application integration suite. The repository has no committed test command, no browser automation setup, and no CI workflow. The following workflows are not covered by the current test file:

- editor initialization and fallback behavior;
- preview synchronization and search/replace interaction;
- localStorage quota/unavailable-storage behavior;
- Markdown import and Markdown/HTML export;
- autosave and reload recovery;
- service-worker registration, cache installation, update, and offline navigation;
- keyboard, screen-reader, mobile viewport, and reduced-motion behavior.

The tests were inspected but **not executed during MM-001**. Running and recording the available test baseline is a separate open backlog item (`MM-003`).

## 5. Findings

### F-01 — Critical: registered service-worker URL does not exist

`PWAManager` registers `/sw.js` with root scope. The repository tree contains `src/utils/sw.js`, but no root-level `sw.js`.

As committed, the requested worker URL cannot resolve to the service-worker source in this repository. Registration is caught and logged as a failure, so the main editor can still initialize, but service-worker caching and update handling cannot work as intended.

Evidence:
- [Service-worker registration](https://github.com/denis991/MarkMirror/blob/main/src/utils/pwa.js#L83-L103)
- [Actual worker source](https://github.com/denis991/MarkMirror/blob/main/src/utils/sw.js)
- [Audited repository tree](https://github.com/denis991/MarkMirror/tree/main/src/utils)

### F-02 — High: precache manifest references missing test paths

The service worker's `STATIC_FILES` list includes:

- `/tests/index.html`
- `/tests/markdownParser.test.js`

The committed test files are instead located at:

- `/src/tests/index.html`
- `/src/tests/markdownParser.test.js`

The worker installs its static cache with `cache.addAll(STATIC_FILES)`. A missing resource causes that precache operation to reject, so correcting the registration URL alone would not make the current install step reliable.

Evidence:
- [Precache list](https://github.com/denis991/MarkMirror/blob/main/src/utils/sw.js#L9-L27)
- [Atomic static precache operation](https://github.com/denis991/MarkMirror/blob/main/src/utils/sw.js#L46-L60)
- [Actual test files](https://github.com/denis991/MarkMirror/tree/main/src/tests)

### F-03 — High: root-absolute paths conflict with project-site deployment

The manifest declares `start_url: "/"` and `scope: "/"`. The application registers `/sw.js` with `scope: "/"`, and the worker precaches root-absolute paths such as `/index.html` and `/src/...`.

The deployment guide describes a project-site URL shaped like `https://<owner>.github.io/<repository>/`. At that URL, a leading slash resolves from the domain root rather than from the repository subpath. The current paths therefore do not describe the documented project-site deployment layout.

A deliberate base-path strategy is needed. It should be tested for both a root/custom-domain deployment and a repository-subpath deployment before either is advertised as supported.

Evidence:
- [Application manifest link](https://github.com/denis991/MarkMirror/blob/main/index.html#L12-L15)
- [Manifest start URL and scope](https://github.com/denis991/MarkMirror/blob/main/manifest.json#L1-L12)
- [Worker registration](https://github.com/denis991/MarkMirror/blob/main/src/utils/pwa.js#L83-L103)
- [Deployment guide](https://github.com/denis991/MarkMirror/blob/main/src/resource/DEPLOYMENT.md#L13-L31)

### F-04 — Medium: manifest screenshots are not present in the repository

The web app manifest lists `screenshots/desktop-1.png` and `screenshots/mobile-1.png`. There is no `screenshots/` directory or corresponding image in the audited tree. These entries should be supplied from a verified running application or removed until genuine screenshots exist.

Evidence:
- [Manifest screenshots](https://github.com/denis991/MarkMirror/blob/main/manifest.json#L70-L85)
- [Repository tree](https://github.com/denis991/MarkMirror/tree/main)

### F-05 — Medium: README and deployment documentation contain stale placeholders

The current README includes a placeholder image from `via.placeholder.com`, `yourusername` GitHub URLs, and a source tree that does not match the current repository. The deployment guide also retains `yourusername` example URLs.

This is a documentation accuracy issue. It should be corrected against the current tree and a verified deployment rather than by inventing a live demo URL. This finding is recorded for the separate README-accuracy task (`MM-002`); it is not counted as implementation work in MM-001.

Evidence:
- [README](https://github.com/denis991/MarkMirror/blob/main/README.md)
- [Deployment guide](https://github.com/denis991/MarkMirror/blob/main/src/resource/DEPLOYMENT.md)

### F-06 — Medium: CDN dependencies lack a unified reproducibility policy

The CodeMirror import map uses package URLs without explicit version pins. Other dependencies are versioned in individual CDN URLs, and the external script/style tags do not specify integrity hashes. There is no lockfile or dependency review workflow.

This is not a claim that a dependency is currently compromised. It is a reproducibility and supply-chain review gap. Choose and document a versioning/integrity policy before expanding the dependency set.

Evidence:
- [Import map and CDN dependencies](https://github.com/denis991/MarkMirror/blob/main/index.html#L46-L69)

### F-07 — Coverage gap: automated checks cover the parser, not the application

The current 15 parser tests do not exercise PWA behavior, storage failure cases, import/export, autosave, editor fallback, or accessibility. There is no automated browser test runner or CI workflow in the repository tree.

The existing browser test page should be retained, but future quality work should add focused tests around the app's high-risk workflows rather than duplicating parser cases.

Evidence:
- [Parser test cases](https://github.com/denis991/MarkMirror/blob/main/src/tests/markdownParser.test.js)
- [Browser test page](https://github.com/denis991/MarkMirror/blob/main/src/tests/index.html)

## 6. Recommended order of follow-up work

These are findings and proposed follow-ups, not tasks completed by this audit:

1. Fix and test the service-worker URL, scope, and precache paths as one coherent PWA lifecycle change.
2. Decide the supported deployment base path and use a consistent path strategy across the HTML entry point, manifest, worker registration, and cache list.
3. Remove or add the missing manifest screenshots; keep only verified assets.
4. Replace README placeholders and outdated tree/URLs after deployment support is verified.
5. Establish the baseline for existing parser tests, then add focused application/browser tests for storage, import/export, editor fallback, PWA, and accessibility.
6. Decide a reproducible external dependency strategy and add CI only when its checks can run from a clean checkout.

## 7. Audit boundaries

- No application source code was changed as part of MM-001.
- No dependencies were installed or added.
- No package manager, build system, or test command was invented.
- Browser/PWA runtime behavior was not executed in this audit; PWA findings above are source/tree path inconsistencies that require a later browser verification.
- The audit is a baseline snapshot. Re-check the default branch before implementing any follow-up because source paths may change.

## References

- [MarkMirror roadmap](ROADMAP.md)
- [Application entry point](../index.html)
- [Main application controller](../src/script/index.js)
- [PWA manager](../src/utils/pwa.js)
- [Service worker source](../src/utils/sw.js)
- [Manifest](../manifest.json)
- [Existing parser tests](../src/tests/markdownParser.test.js)
