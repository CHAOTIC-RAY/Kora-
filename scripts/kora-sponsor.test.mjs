import assert from "node:assert/strict";
import test from "node:test";
import { resolveSponsor } from "../src/lib/ads/sponsorConfig.ts";

const web = { native: false, placement: "library" };
const campaign = {
  VITE_KORA_AD_MODE: "sponsor",
  VITE_KORA_SPONSOR_NAME: "Example bookseller",
  VITE_KORA_SPONSOR_MESSAGE: "Explore the new book selection.",
  VITE_KORA_SPONSOR_URL: "https://example.com/books",
};
test("no default or incomplete paid banner", () => {
  assert.equal(resolveSponsor({}, web), null);
  assert.equal(resolveSponsor({ ...campaign, VITE_KORA_SPONSOR_URL: "" }, web), null);
});
test("preview never appears in production", () => {
  const env = { VITE_KORA_AD_MODE: "preview" };
  assert.equal(resolveSponsor({ ...env, VITE_APP_CHANNEL: "production" }, web), null);
  assert.equal(resolveSponsor({ ...env, DEV: true }, web)?.mode, "preview");
  assert.equal(resolveSponsor({ ...env, VITE_APP_CHANNEL: "beta" }, web)?.href, undefined);
});
test("only the web Library placement is eligible", () => {
  assert.equal(resolveSponsor(campaign, web)?.href, "https://example.com/books");
  for (const placement of ["discover", "reader", "audiobook", "settings"]) {
    assert.equal(resolveSponsor(campaign, { ...web, placement }), null);
  }
  assert.equal(resolveSponsor(campaign, { ...web, native: true }), null);
});
test("unsafe or credential-bearing URLs are rejected", () => {
  for (const url of ["https://user:pass@example.com", "javascript:alert(1)", "http://example.com", "/relative", "//example.com"]) {
    assert.equal(resolveSponsor({ ...campaign, VITE_KORA_SPONSOR_URL: url }, web), null);
  }
});
