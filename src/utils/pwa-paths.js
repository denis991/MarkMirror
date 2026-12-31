/**
 * Resolve application-relative PWA URLs from this module's location.
 * Works for root-hosted deployments and repository subpaths such as /MarkMirror/.
 */
export function getPwaPaths(moduleUrl) {
  const appBase = new URL("../../", moduleUrl);
  return {
    serviceWorkerUrl: new URL("sw.js", appBase).href,
    manifestUrl: new URL("manifest.json", appBase).href,
    scope: appBase.pathname.endsWith("/") ? appBase.pathname : appBase.pathname + "/"
  };
}
