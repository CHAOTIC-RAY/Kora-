import assert from "node:assert/strict";
import test from "node:test";
import { adsterraMessageMatches, buildAdsterraFrame, parseStandardBannerUrl, resolveAdsterraCode } from "../src/lib/ads/adsterraBanner.ts";

const key = "0123456789abcdef0123456789abcdef";
const approved = `https://www.highperformanceformat.com/${key}/invoke.js`;
const env = {
  VITE_KORA_AD_MODE: "adsterra", VITE_KORA_ADSTERRA_APPROVED: "true",
  VITE_KORA_ADSTERRA_MOBILE_CODE_URL: approved, VITE_KORA_ADSTERRA_DESKTOP_CODE_URL: approved,
};
const library = { native: false, placement: "library", slotWidth: 740 };
const channel = "a1e4b83f-af44-4e32-8204-9905e70de5b7";

test("accepts standard approved code format and rejects redirection or arbitrary code hosts", () => {
  assert.equal(parseStandardBannerUrl(approved, "320x50")?.key, key);
  for (const value of [
    approved.replace("https:", "http:"), approved.replace(".com/", ".com.evil.example/"),
    approved.replace("https://", "https://a:b@"), approved.replace("invoke.js", "popup.js"),
    approved + "?redirect=1", "javascript:alert(1)", approved.replace(key, "<script>"),
  ]) assert.equal(parseStandardBannerUrl(value, "320x50"), null);
});
test("off unless explicitly approved, web Library only, with width-aware formats", () => {
  assert.equal(resolveAdsterraCode(env, library)?.width, 728);
  assert.equal(resolveAdsterraCode(env, { ...library, slotWidth: 402 })?.width, 320);
  assert.equal(resolveAdsterraCode({ ...env, VITE_KORA_ADSTERRA_DESKTOP_SIZE: "468x60" }, { ...library, slotWidth: 500 })?.height, 60);
  assert.equal(resolveAdsterraCode(env, { ...library, slotWidth: 319 }), null);
  assert.equal(resolveAdsterraCode(env, { ...library, native: true }), null);
  assert.equal(resolveAdsterraCode(env, { ...library, placement: "discover" }), null);
  assert.equal(resolveAdsterraCode({ ...env, VITE_KORA_ADSTERRA_APPROVED: undefined }, library), null);
});
test("sandbox document has restricted script policy and no session or library data", () => {
  const code = resolveAdsterraCode(env, library);
  const html = buildAdsterraFrame(code, channel);
  assert.match(html, /script-src 'nonce-[a-f0-9]+' https:\/\/www\.highperformanceformat\.com/);
  assert.match(html, /form-action 'none'/);
  assert.match(html, /referrerpolicy="no-referrer"/);
  assert.doesNotMatch(html, /unsafe-eval|document\.cookie|localStorage/);
  assert.throws(() => buildAdsterraFrame({ ...code, scriptUrl: "https://example.com/invoke.js" }, channel));
});
test("accepts status only from the current frame with its matching channel", () => {
  const frame = {};
  const message = { data: { eventName: "kora:adsterra-frame", channel, status: "ready" }, source: frame };
  assert.equal(adsterraMessageMatches(message, frame, channel), "ready");
  assert.equal(adsterraMessageMatches({ ...message, source: {} }, frame, channel), null);
  assert.equal(adsterraMessageMatches(message, frame, "another channel"), null);
  assert.equal(adsterraMessageMatches({ ...message, data: { ...message.data, status: "anything" } }, frame, channel), null);
});
