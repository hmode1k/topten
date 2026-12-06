# Share preview, icon and page name (to-do item 25)

## Behavior
- [x] Browser tab shows the pixel "10" logo (SVG + PNG fallbacks, Apple touch icon, web manifest) instead of the default icon.
- [x] Page name is "Top10" (tab title, share title, manifest).
- [x] Page description (Arabic) in the page head.
- [x] Share preview (Open Graph + Twitter card) with a 1200x630 image of the logo, used by WhatsApp, Telegram, X, etc.
- [x] Image addresses are absolute: built from `VITE_SITE_URL`, else Vercel's production address (`VERCEL_PROJECT_PRODUCTION_URL`), else plain paths.

## Files
`index.html`, `vite.config.ts`, `.env.example`, `public/favicon.svg`, `public/*.png`, `public/site.webmanifest`.

## Notes
- The logo was rebuilt from the screenshot as an exact 7x5 pixel grid, so it is sharp at every size.
- Share sites cache previews; after changing the image, re-scrape with the site's debugger (for example Facebook Sharing Debugger).
- The in-game heading and the privacy/terms pages still say "توب تن"; not changed.
- Not run (skipped at the user's request): lint, typecheck, tests and build.
