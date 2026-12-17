import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  AD_FRAME_TIMEOUT, adsterraMessageMatches, buildAdsterraFrame, resolveAdsterraCode,
  type AdsterraEnv, type BannerCode,
} from "../lib/ads/adsterraBanner";

type Attempt = { code: BannerCode; channel: string; doc: string };
export default function AdsterraBanner({ env }: { env: AdsterraEnv }) {
  const wrapper = useRef<HTMLDivElement>(null);
  const iframe = useRef<HTMLIFrameElement>(null);
  const [width, setWidth] = useState(0);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "unavailable">("idle");
  const candidate = resolveAdsterraCode(env, { native: false, placement: "library", slotWidth: width });

  useLayoutEffect(() => {
    const element = wrapper.current;
    if (!element) return;
    const read = () => setWidth(element.clientWidth);
    read();
    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(read);
      observer.observe(element);
      return () => observer.disconnect();
    }
    window.addEventListener("resize", read);
    return () => window.removeEventListener("resize", read);
  }, []);

  // Install before the iframe can execute its first script.
  useLayoutEffect(() => {
    if (!attempt || status !== "loading") return;
    const onMessage = (event: MessageEvent) => {
      const next = adsterraMessageMatches(event, iframe.current?.contentWindow, attempt.channel);
      if (next) setStatus(next);
    };
    window.addEventListener("message", onMessage);
    const timeout = window.setTimeout(() => setStatus("unavailable"), AD_FRAME_TIMEOUT);
    return () => {
      window.removeEventListener("message", onMessage);
      window.clearTimeout(timeout);
    };
  }, [attempt, status]);

  const loadBanner = () => {
    if (!candidate || attempt || !globalThis.crypto?.randomUUID) return;
    const channel = crypto.randomUUID();
    setAttempt({ code: candidate, channel, doc: buildAdsterraFrame(candidate, channel) });
    setStatus("loading");
  };

  return (
    <div ref={wrapper} className="w-full" data-ad-placement="library">
      {status === "idle" && candidate && (
        <aside aria-label="Optional sponsored banner" className="mx-auto my-5 max-w-[728px] rounded-xl border border-kindle-border bg-kindle-card p-3 text-sm">
          <button type="button" onClick={loadBanner} className="font-semibold underline underline-offset-4">Load sponsored banner</button>
          <p className="mt-1 text-xs opacity-75">Connects to Adsterra. No ad loads unless you choose.</p>
        </aside>
      )}
      {attempt && status !== "unavailable" && (
        <aside aria-label="Advertisement" className="mx-auto my-5 max-w-[728px]" style={{ display: width < attempt.code.width ? "none" : undefined }}>
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider opacity-70">Advertisement</p>
          <iframe ref={iframe} title="Adsterra display advertisement"
            srcDoc={attempt.doc} width={attempt.code.width} height={attempt.code.height}
            sandbox="allow-scripts allow-popups" referrerPolicy="no-referrer" className="block border-0" />
          {status === "loading" && <p role="status" className="sr-only">Loading sponsored banner</p>}
        </aside>
      )}
    </div>
  );
}
