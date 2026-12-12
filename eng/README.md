# Site verification

Run `pnpm build` first. `vjs eng/verify.ts` or `pnpm test` checks the generated
HTML, local links and fragments, inline token contract, contrast ratios, authored
color literals and gzip budgets. CI uses the Node runtime already installed for
Astro; gzip counts can vary slightly between implementations.
