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
The research inventory currently includes 503 records: 28 Last Days, 119 future predictions and 356 messianic claims. The original 147 records retain their research status and stable IDs. The new messianic claims are awaiting review. The inventory paraphrases the claimant's interpretations and separates prediction references from claimed fulfilment references. See research/methodology.md.

Data is organized via `data/collections.json` (manifest), `data/claims/*.json` (one array per collection), and `data/sources.json` (shared source registry). The Astro build and Deno validators use a shared manifest assembler. Adding another collection requires a manifest entry, source record and a claim JSON file; if using TypeScript, extend the claim union only for new record shapes. Do not edit generated pages. See `docs/claim-collections.md`.

Use NRSVUE links to BibleGateway; do not assume future events are fulfilled. Separate textual support, fulfilment and evidential significance. Do not copy extensive copyrighted translation text. BibleGateway API authentication and licensing remain to be verified; do not expose tokens in the browser.

## Publishing
In Settings > Pages, choose GitHub Actions as the source, then run the workflow. Expected URL: https://jmmeijer.github.io/Prophecy-under-Scrutiny/. Every claim is statically generated. Deployment only runs for main. Pull requests validate/build without publishing.

Initial design is intentionally minimal. Subsequent research and features should use branches and pull requests.
