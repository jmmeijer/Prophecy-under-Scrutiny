# UI baseline findings — 2026-12-12

Issue #72. Evidence from [UI baseline audit run 48904264525](https://github.com/jmmeijer/Prophecy-under-Scrutiny/actions/runs/48904264525), [artifact 16585191265](https://github.com/jmmeijer/Prophecy-under-Scrutiny/actions/runs/48904264525/artifacts/16585191265). PR #82 head b80493b2597c455ad44b6513b87c63279ef3fab2; tested PR merge ref 439e6e03526276885cebec6c01386416113fcbeb; subsequent main merge cc2a668f1e66edaae332a5e418678e3123c6aa0c. Chromium 158.0.8127.88. Unreviewed example at capture: MP-096. Artifact retention is 30 days; download for longer retention.

## Measured baseline

- 100/100 primary captures (ten route/states, five widths, two themes); 180 PNGs total, plus report.json.
- No reported page errors or document-level horizontal overflow.
- One h1 and one main landmark on all 100 configurations.
- 66,720 sampled text/background instances, 60 skipped by the limited contrast sampler; no flagged pairs. These counts include repeated instances and are not unique WCAG tests. Images, overlays, graphic labels and other untested combinations remain outside this result.
- 800 recorded initial Tab stops; all reported at least partially within viewport. Skip-to-content is first in every case, with a solid 2px outline. 780 stops recorded solid 2px outline; 20 recorded none (search input in both explorer states across every width/theme). Source inspection confirms the input intentionally removes its own outline and applies a 2px outline to the parent via focus-within. This is not a confirmed missing focus indicator; visually verify the parent ring.
- Interactive chart and argument captures succeeded; existing build and research browser checks remain separate.

## Visual review

Representative screenshots were reviewed across all five widths: 1440 light, 1280 dark, 768 light, 390 light and 320 dark contact sheets (all ten primary states in each), plus individual 390 dark chart and 320 dark argument screenshots. This is a screenshot-based review of sampled states, not interactive testing by a human participant.

| ID / priority | Evidence (artifact PNG) | Finding / proposed acceptance | Existing issue |
| --- | --- | --- | --- |
| UX-01 high | 320-dark-home.png, 320-dark-claims.png | Sources link is partly clipped at right edge of navigation; theme control wraps to its own line. CSS intentionally allows nav overflow-x:auto, so no document overflow is reported. All destinations should be discoverable without hidden horizontal scrolling; verify keyboard and touch, not just document width. | #74 |
| UX-02 high | 390-light-claims.png, 390-light-filtered.png, 320-dark-claims.png | Full filter panel consumes initial mobile viewport; no result row is visible. At 320 the collection choices wrap into four rows. Introduce compact search/results-first mobile layout and disclosure for secondary facets. Keep active filters and count visible. | #76 |
| UX-03 high | 390-light-assessment.png, 320-dark-figures.png, 1440-light-assessment.png | Section navigation wraps to three or more lines on narrow screens, and findings/assessment are below initial viewport. Make key findings easier to reach, compact contents with stable deep links; keep source/claim provenance. | #75 |
| UX-04 medium | 1440-light-home.png, 390-light-home.png | Hero dominates top screen; inventory and progress are below fold. Photo and editorial branding work well; retain while shortening introductory sequence and making search/discovery prominent. | #77 |
| UX-05 medium | 1440-light-research.png, 390-light-research.png | Collection report followed immediately by individual claim card inventory, visually duplicating discovery purpose. Curate real syntheses; route individual assessments to explorer. | #78 |
| UX-06 medium | 1440-light-sources.png, 390-light-sources.png | Bibliography entry point is text/list oriented without search. Add discovery and metadata/backlinks without losing source provenance. | #79 |
| UX-07 medium | 320-dark-figures-argument.png | Diagram fits without overflow, but its embedded text is very small relative to surrounding article text. Text alternative is present but collapsed. Investigate legible responsive rendering or purposeful stacked/text view at narrow widths; retain semantics, sources and existing fallbacks. | #73 / #75 |
| UX-08 verify | report.json, 390-light-claims.png | Search input has no own focus outline in telemetry; parent focus-within rule supplies ring. Test actual focused appearance and contrast, then extend focus capture beyond first Tab stop. | #73 / #76 |

## Preserve

Coherent ink/ivory/brass editorial identity, strong heading hierarchy, restrained containers, explicit draft/awaiting-review states, readable long-form prose, light/dark theme support, and source-linked figures. In 390-dark-figures-chart.png the chart, data disclosure, explanatory caption and source remain visible and well organized. Avoid rebuilding working components for cosmetic novelty.

## Priorities

Proceed with shared tokens and navigation (#73–74), then claim reading and explorer (#75–76). Keep existing routes, data and evidence intact. Baseline screenshots are not pixel-perfect golden fixtures because live research content changes.

## Remaining verification

No direct manual keyboard interaction, touch interaction, screen-reader use, 200% zoom, complete focus sequence, image/overlay contrast assessment or representative reader task testing was performed here. The automated keyboard sequence and screenshot review are useful but partial. Do not claim WCAG compliance or close #72 as fully verified until manual checks are performed or explicitly deferred with owner agreement. Follow-up implementation can use the measured baseline while these checks remain tracked. No research or interface changes are included in this findings document.
