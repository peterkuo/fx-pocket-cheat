# FX Pocket Cheat

An offline-first travel shopping exchange rate cheat sheet for phones, tablets, and desktop browsers. Lock a manual exchange rate once, and instantly view a two-way price table comparing cash equivalents against foreign credit card fees and cashback.

Live site (pending initial GitHub Pages publication): `https://peterkuo.github.io/fx-pocket-cheat/` · Public directory: `https://peterkuo.github.io/webApps/`

## Highlights

- **Locked manual rates**: Prevent accidental edits while checking out in busy shops or underground markets. Switch rate display direction (`1 Foreign = X Home` / `1 Home = X Foreign`) with one tap.
- **Two-way price cheat sheet**: Generates sensible price tiers automatically based on currency magnitude (e.g., JPY/KRW, VND/IDR, USD/EUR/GBP). Side-by-side on desktop; thumb-friendly segmented tabs on mobile.
- **Card fee vs. cashback comparison**: Enter your foreign transaction fee % and card cashback % to see immediately whether paying by card saves money or costs more than cash.
- **Quick checkout calculator**: Safe `+` / `-` expression input (e.g., `1200 + 500`, zero `eval`), optional `-8%` / `-10%` tax-free adjustment pills, one-tap copy, and price pinning into the table.
- **Multiple trip cards & JSON backup**: Save up to 20 trip cards locally, share non-sensitive card settings via URL parameters, copy a plain-text cheat sheet, and export/import JSON backups anytime.
- **100% offline & zero ads**: Pure static front-end with zero external CDNs, no sign-in, no tracking cookies, and full single-file offline HTML export.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/fx-pocket-cheat/`. The request uses a fixed title and a random cache buster. It excludes URL parameters (including shared card parameters), fragments, user input, and actions. Local previews, offline launches, and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it. Both modes can use their last complete copy offline.

With the page focused, press `Ctrl+S`, `⌘S`, or **? → Download offline HTML** to save a standalone single-file copy that never auto-updates.

For iPhone and iPad, use Safari’s Share menu → **Add to Home Screen**. For Android phones and tablets, open Chrome’s menu → **Install** or **Add to Home screen**. Launch once online to cache the app.

## Languages

Automatic mode uses the browser’s primary language or falls back to English if unsupported. All 18 languages are supported, including RTL layout for Arabic (`ar`).

## Version history

Open Help (`?`) and expand **Version history** while online to open or download earlier fixed releases. Each release uses separate preferences.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root.

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

Open [the preview](http://127.0.0.1:4173/). Current release: `v001 · Beta`.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

*Disclaimer: FX Pocket Cheat is for offline reference only. Actual foreign credit card charges follow your card issuer’s settlement rate, fees, and terms.*

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
