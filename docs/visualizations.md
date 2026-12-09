# Research visualizations

Canonical claims are stored in collection files under data/claims/, registered in data/collections.json; source metadata is in data/sources.json. Each reviewed or draft claim may have a companion file in data/visualizations/CLAIM-ID.json. The file is validated against schemas/visualization.schema.json (JSON Schema 2020-12, Ajv) and cross-checked against the claim inventory and source registry. Existing analyses work without any companion file.

## Authoring
- Every figure has a stable unique ID, title, caption, accessible description, section and registered sources from its claim.
- Chart points have explicit units, numeric values and optional notes/source IDs. Line charts require strictly increasing numeric x values. Bars begin at zero. Historical estimates and bounds are labelled; do not present invented data or numerical evidence scores.
- Argument graphs use typed nodes and edges. An invalid arrow is explicitly labelled. Mermaid syntax is generated from plain text, never accepted from JSON.
- Timelines are ordered but not scaled. Comparisons are ordinary HTML tables; observer-distribution is the initial reusable conceptual SVG; summaries keep observations and conclusions separate.
- Optional sections layouts support analysis_paragraph (zero-based paragraph index from original analysis), heading, paragraph, quote with registered source_id, and visualization ref. Every original paragraph must occur exactly once and in order; every figure attached to an explicit section must occur once. If no explicit layout exists, the renderer splits original prose into paragraphs and appends the section's figures.
- All existing research prose and assessments remain authoritative and unchanged. Figures summarize already recorded research rather than silently adding new conclusions.

## Rendering
Astro creates static HTML for each claim. ECharts renders light and dark SVG charts at build time; a Vue island enhances them with responsive interactive SVG charts when visible. An HTML data table is always available. Mermaid is lazy-loaded by a Vue island and renders typed argument graphs under strict security settings, with HTML labels disabled. Static node/relationship lists remain available without JavaScript or on failure. Timelines, comparison tables, conceptual diagrams and evidence summaries use native HTML/CSS/SVG. All assets and dependencies are self-hosted.

## Validation
Run deno task validate, deno task build, then deno task validate:build. The first validates the figure schema, source references, claim IDs, chart values, graph endpoints and paragraph/figure placement. The last checks generated pages for every figure and required static fallbacks. Run deno task test:browser after building to exercise hydration, desktop/mobile viewport overflow, theme switching and no-JavaScript fallbacks using Playwright. GitHub Actions uses its preinstalled Chrome via PUS_BROWSER_CHANNEL=chrome; locally install Chromium using deno run -A npm:playwright@1.58.2 install chromium or set PUS_BROWSER_CHANNEL to an installed supported browser. The browser test is a smoke test, not a substitute for human visual and assistive-technology review.
