# Prophecy Under Scrutiny

An evidence-based investigation of biblical prophecy. This is the initial technical scaffold, not a finished research publication.

## Stack
Astro (static output, built-in Vite), Vue 3, TypeScript, npm, plain CSS and GitHub Pages. Use Node.js 24 LTS.

## Development
```sh
npm install
npm run dev
npm run validate
npm run build
npm run preview
```

Commit the generated package-lock.json after the first successful install; CI uses npm ci when a lockfile exists. No backend or API credentials are required.

## Research
The initial JSON contains three unreviewed smoke-test records. The existing 147-entry starter inventory and FT-037 draft have not yet been imported; replace data/claims.json with the reviewed import, preserving source IDs. The source list has 28 last-days entries and 119 future predictions. See research/methodology.md.

Use NRSVUE links to BibleGateway; do not assume future events are fulfilled. Separate textual support, fulfilment and evidential significance. Do not copy extensive copyrighted translation text. BibleGateway API authentication and licensing remain to be verified; do not expose tokens in the browser.

## Publishing
In Settings > Pages, choose GitHub Actions as the source, then run the workflow. Expected URL: https://jmmeijer.github.io/Prophecy-under-Scrutiny/. Every claim is statically generated. Deployment only runs for main. Pull requests validate/build without publishing.

Initial design is intentionally minimal. Subsequent research and features should use branches and pull requests.
