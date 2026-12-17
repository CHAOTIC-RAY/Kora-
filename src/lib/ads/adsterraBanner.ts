export const AD_FRAME_TIMEOUT = 12_000;

type StandardSize = "320x50" | "728x90" | "468x60";
export type AdsterraEnv = {
  VITE_KORA_AD_MODE?: string;
  VITE_KORA_ADSTERRA_APPROVED?: string;
  VITE_KORA_ADSTERRA_MOBILE_CODE_URL?: string;
  VITE_KORA_ADSTERRA_DESKTOP_CODE_URL?: string;
  VITE_KORA_ADSTERRA_DESKTOP_SIZE?: "728x90" | "468x60";
};

export type BannerCode = {
  origin: string;
  scriptUrl: string;
  key: string;
  width: number;
  height: number;
};

const dimensions = { "320x50": [320, 50], "728x90": [728, 90], "468x60": [468, 60] } as const;
const IDENTIFIER = /^[a-f0-9]{32}$/i;
const APPROVED_SCRIPT_DOMAIN = /^(?:[a-z0-9-]+\.)*highperformanceformat\.com$/i;

/** Only the known standard banner tag shape is supported; review any alternate host separately. */
export function parseStandardBannerUrl(value: string | undefined, size: StandardSize): BannerCode | null {
  if (!value || !Object.hasOwn(dimensions, size)) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || url.port || url.username || url.password || url.search || url.hash ||
        !APPROVED_SCRIPT_DOMAIN.test(url.hostname)) return null;
    const match = /^\/([a-f0-9]{32})\/invoke\.js$/i.exec(url.pathname);
    if (!match || !IDENTIFIER.test(match[1])) return null;
    const [width, height] = dimensions[size];
    return { origin: url.origin, scriptUrl: url.href, key: match[1], width, height };
  } catch {
    return null;
  }
}

export function resolveAdsterraCode(
  env: AdsterraEnv,
  options: { native: boolean; placement: string; slotWidth: number },
): BannerCode | null {
  if (options.native || options.placement !== "library" || env.VITE_KORA_AD_MODE !== "adsterra" ||
      env.VITE_KORA_ADSTERRA_APPROVED !== "true") return null;
  const desktopSize = env.VITE_KORA_ADSTERRA_DESKTOP_SIZE === "468x60" ? "468x60" : "728x90";
  const desktop = parseStandardBannerUrl(env.VITE_KORA_ADSTERRA_DESKTOP_CODE_URL, desktopSize);
  if (desktop && options.slotWidth >= desktop.width) return desktop;
  const mobile = parseStandardBannerUrl(env.VITE_KORA_ADSTERRA_MOBILE_CODE_URL, "320x50");
  return mobile && options.slotWidth >= mobile.width ? mobile : null;
}

function attr(value: string) {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

/** The parent never runs vendor JS. A nonce authorizes only this document's bootstrap. */
export function buildAdsterraFrame(code: BannerCode, channel: string): string {
  if (!/^[a-f0-9-]{36}$/i.test(channel)) throw new Error("Invalid banner channel");
  const nonce = channel.replace(/-/g, "");
  const size = `${code.width}x${code.height}` as StandardSize;
  const validated = parseStandardBannerUrl(code.scriptUrl, size);
  if (!validated || validated.origin !== code.origin || validated.key !== code.key) throw new Error("Invalid banner code");
  const csp = [
    "default-src 'none'", `script-src 'nonce-${nonce}' ${validated.origin}`,
    "style-src 'unsafe-inline'", "img-src https: data:", "frame-src https:",
    `connect-src ${validated.origin}`, "object-src 'none'", "base-uri 'none'", "form-action 'none'",
  ].join("; ");
  const cfg = JSON.stringify({
    key: validated.key, format: "iframe", height: validated.height, width: validated.width, params: {},
  });
  return `<!doctype html><html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${attr(csp)}"><meta name="referrer" content="no-referrer">
<style>html,body{margin:0;width:100%;height:100%;overflow:hidden}</style></head><body>
<script nonce="${nonce}">
var atOptions = ${cfg};
(function () {
  var channel = "${channel}";
  var origin = "${validated.origin}/";
  var observer;
  var eventName = "kora:adsterra-frame";
  function send(status) { parent.postMessage({ eventName: eventName, channel: channel, status: status }, "*"); }
  function scan() {
    var frame = Array.from(document.querySelectorAll("iframe")).find(function (node) {
      var src = node.getAttribute("src");
      if (!src || src === "about:blank") return false;
      try { if (new URL(src, origin).protocol !== "https:") return false; } catch (_) { return false; }
      var bounds = node.getBoundingClientRect();
      return bounds.width >= ${validated.width - 4} && bounds.height >= ${validated.height - 4};
    });
    if (!frame) return;
    observer.disconnect();
    send("ready");
  }
  observer = new MutationObserver(scan);
  observer.observe(document.body, { childList: true, subtree: true, attributes: true });
  window.addEventListener("error", function (error) {
    if (error.target && error.target.tagName === "SCRIPT") { observer.disconnect(); send("unavailable"); }
  }, true);
}());
</script><script src="${attr(validated.scriptUrl)}" referrerpolicy="no-referrer"></script>
</body></html>`;
}

export function adsterraMessageMatches(
  event: Pick<MessageEvent, "source" | "data">,
  frameWindow: Window | null | undefined,
  channel: string,
): "ready" | "unavailable" | null {
  if (!frameWindow || event.source !== frameWindow || !event.data || typeof event.data !== "object") return null;
  if (event.data.eventName !== "kora:adsterra-frame" || event.data.channel !== channel) return null;
  return event.data.status === "ready" || event.data.status === "unavailable" ? event.data.status : null;
}
