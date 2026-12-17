export type SponsorMode = "preview" | "sponsor";
export type SponsorConfig = {
  mode: SponsorMode;
  name: string;
  message: string;
  href?: string;
};

export type SponsorEnv = {
  DEV?: boolean;
  VITE_APP_CHANNEL?: string;
  VITE_KORA_AD_MODE?: string;
  VITE_KORA_SPONSOR_NAME?: string;
  VITE_KORA_SPONSOR_MESSAGE?: string;
  VITE_KORA_SPONSOR_URL?: string;
};

export function resolveSponsor(
  env: SponsorEnv,
  context: { native: boolean; placement: string },
): SponsorConfig | null {
  if (context.native || context.placement !== "library") return null;

  if (env.VITE_KORA_AD_MODE === "preview") {
    if (!env.DEV && env.VITE_APP_CHANNEL !== "beta") return null;
    return { mode: "preview", name: "Kora sponsor preview", message: "Test placement only. No live advertisement." };
  }
  if (env.VITE_KORA_AD_MODE !== "sponsor") return null;
  const name = env.VITE_KORA_SPONSOR_NAME?.trim();
  const message = env.VITE_KORA_SPONSOR_MESSAGE?.trim();
  const raw = env.VITE_KORA_SPONSOR_URL?.trim();
  if (!name || !message || !raw || name.length > 42 || message.length > 100) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    return { mode: "sponsor", name, message, href: url.href };
  } catch {
    return null;
  }
}
