# Kora ads rollout

## First placement

Reuse the existing bottom of Library. One labelled, in-flow banner below the content; no sticky ads, pop-unders, push ads, forced redirects or auto-refresh. Keep Discover, readers, audiobooks, file and search flows, sign-in, transfer and Android ad-free in the first rollout. Do not tie ad selection or targeting to books, reading history, or files.

## What is ready

The direct-sponsor card loads no third-party code, images or impression trackers. It appears only on the web Library with an explicitly configured campaign, uses a sponsored external HTTPS link and sends no referrer. Default is off; missing or invalid configuration yields no slot. Use `VITE_KORA_AD_MODE=preview` only in local dev or a beta build to review placement without any paid traffic. `sponsor` mode requires the approved sponsor name, short message and destination in build variables from `.env.example`. These are public display values, not secrets. To roll back, clear `VITE_KORA_AD_MODE` and rebuild.

Validate mobile and desktop layouts, keyboard navigation and touch targets, and make sure the banner stays out of the reader, Android WebView, and Discover. Check blank/invalid settings on a production build. Start with one approved sponsor, then evaluate reader complaints and loading performance before changing the placement.

## Network ads (not enabled)

The existing Adsterra experiment on `cursor/ad-banner-edec` places 320×50 mobile and 728×90 (or 468×60) desktop banners. Do not merge it unchanged: the timeout can collapse a loaded banner, and it modifies the whole app's security policy. Use approved standard display code only after the publisher account, domain, and applicable content are approved. The vendor documentation directs publishers to retrieve the approved codes from **Websites → Get code**. Verify the network supports the proposed isolation before deploying it, and reserve fixed dimensions only for an eligible visible slot. Keep third-party code isolated from Kora's app and its local library; confirm applicable privacy and consent requirements, age/creative suitability, and any provider-supplied authorized seller entries before loading ads. Use provider test traffic, not real-ad self-clicks. Do not paste passwords, private account credentials or banking data into repo files.

- [Adsterra display banner setup](https://adsterra.com/blog/how-banner-ads-make-money/)
- [AdSense site review](https://support.google.com/adsense/answer/7584263) is site-wide, not an approval for an individual slot. Do not assume the current Kora site is eligible before reviewing external sources and content rights.
- A future Android network integration is a separate decision. [AdMob's readiness review](https://support.google.com/admob/answer/10564477) requires a public listing in a supported app store for full serving. Do not repurpose the web snippet inside the APK.

### Adsterra pilot on this branch

Adsterra is the selected network. The Library component stages standard display banners; the provider script cannot access Kora’s app, files, local storage, or reading history. The app never runs the publisher’s markup directly: validate the approved standard `invoke.js` URL and expected dimensions, then run the banner in an opaque-origin sandbox. No provider requests run before the visitor explicitly loads the optional banner. That interaction is not a substitute for reviewing privacy/consent requirements before a live launch. No popup-to-escape-sandbox, top navigation, auto-refresh or background impression tracking. Unexpected markup/hosts are rejected, not enabled with an open policy.

1. Confirm the domain and its content are eligible. In Adsterra Publisher, use **Websites → Get code** for the approved **320×50** and **728×90** standard banners (or 468×60 desktop). Confirm ad-category restrictions, publisher approval, consent, seller declarations if supplied, and that the provider accepts sandboxed placements. Review the exact snippets for their dimensions and host; this implementation only accepts the expected `https://…highperformanceformat.com/<32-hex-key>/invoke.js` format. A different hostname requires review, not a wildcard.
2. In a private, provider-approved test build, set the URLs and dimensions from `.env.example`; enable the approval flag only after the above checks. Verify delivery and destination behavior with provider-authorized test traffic. A ready frame in the UI is not a confirmed paid impression. Keep Discover and the native APK disabled.
3. Check the inner slot width as well as the viewport at 320, 360 and 390 CSS pixels. Padding can make a 320 px viewport ineligible for a 320 px banner; this is not provider no-fill. In a mock preview, load the desktop format, narrow below its width, then widen again. The frame must be removed and must not reload or switch zone without a new click. Check keyboard activation and the no-fill announcement.
4. Confirm supported and applied sensitive-creative category blocks for both actual standard Display Banner zones before serving; the sandbox isolates code, not subject matter. Keep the pilot off if suitable category controls and provider-approved testing cannot be confirmed.
5. Rebuild with `VITE_KORA_AD_MODE=adsterra` only after an end-to-end approved preview. Remove `VITE_KORA_ADSTERRA_APPROVED` or clear the mode and rebuild to stop all Adsterra requests. No approved codes have been added yet.
