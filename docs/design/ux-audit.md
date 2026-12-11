# Baseline UX audit

Source-based assessment of main at `3af84b230080728524fb7369b841d45254c6a94d` (after PR #70). The prior inspected frontend revision was `f43d990f20b0c528f55c07546ef873187638f741`; the intervening merge changed only claim, source and visualization data. No live browser screenshots or manual accessibility testing were performed for this baseline. Findings below are code observations or hypotheses to verify, not measured usability failures.

| Area | Observed implementation | Improvement to investigate |
| --- | --- | --- |
| Identity | Existing ink/ivory/brass palette, serif headings, critical-apparatus brand, sourced Celsus photograph | Preserve identity; avoid generic dashboard appearance |
| Shared layout | BaseLayout.astro has skip link, landmarks, navigation, canonical metadata and persistent theme | Test focus order, small screens, current navigation and theme contrast; preserve working features |
| Homepage | index.astro has large hero, method strip and evaluation-standard section before inventory; featured analyses use first three records | Surface discovery earlier; use truthful recent/featured selection; retain methodology link and image attribution |
| Claims | ClaimExplorer.vue filters by group/status/category/issue and sorts; initial URL parameters group/category/issue only; renders all matching rows | URL synchronization, pagination, applied filters, query normalization, counts, mobile controls; preserve existing deep links |
| Claim details | claims/[id].astro has breadcrumbs, section navigation, key findings and fallback, separate assessment dimensions, expandable criterion review, supporting sidebar | Prioritize reading hierarchy, sticky/collapsible contents, direct links into criteria, deduplicate presentation; keep counterarguments and limitations visible |
| Research | research.astro lists collection report and a card for every analyzed claim | Make synthesis and thematic work prominent; route individual discovery through Claims |
| Sources | sources.astro lists registered sources and original claim lists, translation, standard and photo attribution | Search and meaningful metadata, backlinks to claims, preserve access limitations and attribution |
| Figures | Existing dedicated components, styles, data contract and browser tests | Preserve source links, fallback, responsive rendering and semantic meaning |
| Tests | pages.yml invokes Deno validation, build, build validation and Playwright Chromium tests | Extend coverage rather than duplicate infrastructure; verify screenshots, interactions and accessibility |

## Baseline visual audit still required

Capture home, filtered/unfiltered explorer, analyzed claim with figures, unreviewed claim, methodology, issue glossary, research index and sources in light and dark themes. At minimum use 1280 and 390 CSS-pixel widths; add 1440, 768 and 320 where applicable. Record commit, browser/version, viewport, theme, URL, screenshot and reproducible observation. Check keyboard navigation, focus, layout reflow and text contrast. Store stable baseline screenshots as CI artifacts or explicitly agreed fixtures, not a bulk set of binary images in the repository by default. Separate observed issues from design hypotheses.

## External reference points

- [NN/g: progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/) — layer detail by task rather than hiding critical evidence.
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/) — accessibility criteria.
- [Our World in Data](https://ourworldindata.org/) — integrated narrative, evidence and figures.
- [Stanford Encyclopedia of Philosophy](https://plato.stanford.edu/) — long-form navigation and references.
- [Bible Odyssey](https://www.bibleodyssey.org/) — accessible scholarly presentation.
- [Full Fact](https://fullfact.org/) — claim/evidence distinction.

These are design reference points, not proof that their patterns suit every page. Validate with actual tasks and representative readers.
