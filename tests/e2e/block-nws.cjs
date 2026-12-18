// Preloaded with NODE_OPTIONS="--require ..." by playwright.e2e.config.ts when E2E_NWS_DOWN=1.
// Makes every server-side fetch to api.weather.gov fail, like the NWS feed being down. Nothing else changes.
const original = globalThis.fetch;
const NWS = /^https?:\/\/api\.weather\.gov(\/|$)/i;

function urlOf(input) {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.href;
  return input && typeof input.url === "string" ? input.url : "";
}

globalThis.fetch = function blockedNwsFetch(input, init) {
  if (NWS.test(urlOf(input))) {
    return Promise.reject(new TypeError("fetch failed (e2e test: api.weather.gov is blocked)"));
  }
  return original.call(this, input, init);
};
