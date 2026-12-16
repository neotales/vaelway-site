# Vaelway documentation

Source for [vaelway.com](https://vaelway.com), covering [Vaelway](https://github.com/vaelworks/vaelway) `0.0.0-alpha.1`.

Use Node 24 and pnpm 12.26.0. Run `pnpm install --frozen-lockfile` and `pnpm dev`.
For a static release, run `pnpm build` then `pnpm test`. Serve `dist/` at the site root.
Set `SITE_URL` at build time to override the canonical origin.

Edit pages under `src/content/docs/`. Sidebar order lives in `astro.config.mjs`.
`src/tokens.css` is the Vaelway and shared theme subset generated from the Atlas
registry at `cc76f24`. `src/themes.json` supplies the picker and pre-paint mode map.
Only selected expressive themes load files from `public/themes/`.

MIT licensed. See [LICENSE.md](LICENSE.md).
