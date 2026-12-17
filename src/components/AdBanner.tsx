import { Capacitor } from "@capacitor/core";
import { ExternalLink } from "lucide-react";
import { resolveSponsor, type SponsorEnv } from "../lib/ads/sponsorConfig";

export default function AdBanner({ placement }: { placement: "library" }) {
  const env = import.meta.env as SponsorEnv;
  const sponsor = resolveSponsor(env, { native: Capacitor.isNativePlatform(), placement });
  if (!sponsor) return null;

  const card = (
    <>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-semibold uppercase tracking-wider opacity-70">
          {sponsor.mode === "preview" ? "Ad preview" : "Sponsored"}
        </p>
        <p className="mt-0.5 text-sm font-semibold break-words">{sponsor.name}</p>
        <p className="mt-0.5 text-xs leading-snug break-words opacity-75">{sponsor.message}</p>
      </div>
      {sponsor.href && <ExternalLink aria-hidden="true" className="h-4 w-4 shrink-0" />}
    </>
  );
  return (
    <aside aria-label={sponsor.mode === "preview" ? "Ad preview" : "Sponsored content"}
      data-ad-placement={placement} className="mx-auto my-5 w-full max-w-[728px]">
      {sponsor.href ? (
        <a className="flex min-h-[50px] items-center gap-3 rounded-xl border border-kindle-border bg-kindle-card px-4 py-2 md:min-h-[90px] focus-visible:outline focus-visible:outline-2"
          href={sponsor.href} target="_blank" rel="sponsored noopener noreferrer" referrerPolicy="no-referrer">
          {card}
        </a>
      ) : (
        <div className="flex min-h-[50px] items-center gap-3 rounded-xl border border-kindle-border bg-kindle-card px-4 py-2 md:min-h-[90px]">
          {card}
        </div>
      )}
    </aside>
  );
}
