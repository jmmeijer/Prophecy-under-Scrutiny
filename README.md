# Prophecy Under Scrutiny

An evidence-based investigation of biblical prophecy. This is the initial technical scaffold, not a finished research publication.

## Stack
Astro (static output, built-in Vite), Vue 3, TypeScript, Deno 2, plain CSS and GitHub Pages. Deno is the development runtime and package manager; npm packages remain declared in package.json.

## Development
```sh
deno install
deno task dev
deno task validate
deno task build
deno task preview
```

Install Deno 2.8.x (the version line used by CI). The committed deno.lock records resolved dependency versions. CI uses deno ci for reproducible installs; commit deliberate lockfile changes alongside dependency updates. Do not generate package-lock.json. No backend or API credentials are required.

The validator is run with read permission limited to data/. Astro's npm-compatible CLI runs with broader permissions through deno task; the build is not fully sandboxed. Dependency lifecycle scripts are not blanket-enabled; investigate any package-specific requirements before granting them.

## Research
The initial research inventory contains 147 entries: 28 last-days claims and 119 future predictions, preserving source IDs. One entry (FT-037) contains a draft analysis; the remaining entries are unreviewed. The inventory is paraphrased from the supplied list, and original source arguments still require individual verification. See research/methodology.md.

Use NRSVUE links to BibleGateway; do not assume future events are fulfilled. Separate textual support, fulfilment and evidential significance. Do not copy extensive copyrighted translation text. BibleGateway API authentication and licensing remain to be verified; do not expose tokens in the browser.

## Publishing
In Settings > Pages, choose GitHub Actions as the source, then run the workflow. Expected URL: https://jmmeijer.github.io/Prophecy-under-Scrutiny/. Every claim is statically generated. Deployment only runs for main. Pull requests validate/build without publishing.

Initial design is intentionally minimal. Subsequent research and features should use branches and pull requests.
